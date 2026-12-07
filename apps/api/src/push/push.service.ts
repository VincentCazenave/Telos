import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  COMPANION_NOTIFICATIONS,
  correlationsAvailability,
  type NotificationKind,
  notificationRoute,
} from '@telos/shared';
import { type Model, Types } from 'mongoose';
import { DayEntry } from '../days/day-entry.schema.js';
import { Goal } from '../goals/goal.schema.js';
import { MonthReview } from '../reviews/month-review.schema.js';
import { User } from '../users/user.schema.js';
import { Device } from './device.schema.js';
import { type PushCandidate, pushCandidates } from './push-planner.js';
import { PushSender } from './push-sender.js';

export interface TickReport {
  users: number;
  sent: number;
  skipped: number;
  removedDevices: number;
}

/** Tâche périodique : envoie les rappels dus, écrits par le compagnon de chaque utilisateur. */
@Injectable()
export class PushService {
  private readonly log = new Logger(PushService.name);

  constructor(
    @InjectModel(Device.name) private readonly devices: Model<Device>,
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Goal.name) private readonly goals: Model<Goal>,
    @InjectModel(DayEntry.name) private readonly days: Model<DayEntry>,
    @InjectModel(MonthReview.name) private readonly reviews: Model<MonthReview>,
    private readonly sender: PushSender,
  ) {}

  async tick(now = new Date()): Promise<TickReport> {
    const report: TickReport = { users: 0, sent: 0, skipped: 0, removedDevices: 0 };
    const userIds = await this.devices.distinct('userId').exec();
    for (const userId of userIds as Types.ObjectId[]) {
      const user = await this.users.findById(userId).select('+lastPush').exec();
      if (!user) continue;
      report.users += 1;
      for (const candidate of pushCandidates(user, now)) {
        const verdict = await this.worthSending(userId, candidate);
        if (verdict === 'later') continue;
        // Marqué avant l'envoi : une tâche concurrente ne renverra pas la même notification.
        await this.users
          .updateOne(
            { _id: userId },
            { $set: { [`lastPush.${candidate.kind}`]: candidate.periodKey } },
          )
          .exec();
        if (verdict === 'skip') {
          report.skipped += 1;
          continue;
        }
        const text = COMPANION_NOTIFICATIONS[user.companion][candidate.kind];
        const route = notificationRoute(candidate.kind, candidate.periodKey);
        for (const device of await this.devices.find({ userId }).exec()) {
          const result = await this.sender.send(device.platform, device.token, { ...text, route });
          if (result === 'sent') report.sent += 1;
          if (result === 'gone') {
            await device.deleteOne();
            report.removedDevices += 1;
          }
        }
      }
    }
    if (report.sent) this.log.log(`Push : ${report.sent} envoyée(s)`);
    return report;
  }

  /**
   * Un rappel n'a de sens que s'il reste quelque chose à faire. `later` : pas
   * encore (corrélations pas débloquées), on réessaiera sans rien marquer.
   */
  private async worthSending(
    userId: Types.ObjectId,
    { kind, periodKey }: PushCandidate,
  ): Promise<'send' | 'skip' | 'later'> {
    const checks: Record<NotificationKind, () => Promise<'send' | 'skip' | 'later'>> = {
      day: async () => {
        const goals = await this.goals
          .find({ userId, horizon: 'day', periodKey })
          .select('done')
          .lean();
        return goals.length > 0 && goals.every((g) => g.done) ? 'skip' : 'send';
      },
      evening: async () =>
        (await this.days.exists({ userId, date: periodKey })) ? 'skip' : 'send',
      month: async () =>
        (await this.reviews.exists({ userId, month: periodKey })) ? 'skip' : 'send',
      wrap: async () => 'send',
      correlations: async () => {
        const first = await this.days.findOne({ userId }).sort({ date: 1 }).select('date').lean();
        return correlationsAvailability(first?.date ?? null, periodKey).unlocked ? 'send' : 'later';
      },
    };
    return checks[kind]();
  }
}
