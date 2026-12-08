import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { LIMITS, periodKeyFor } from '@telos/shared';
import { type Model, Types } from 'mongoose';
import { VoiceUsage } from './voice-usage.schema.js';

/** Quota de récits vocaux par jour, compté dans le fuseau de l'utilisateur (pas la date envoyée). */
@Injectable()
export class VoiceQuota {
  constructor(@InjectModel(VoiceUsage.name) private readonly usage: Model<VoiceUsage>) {}

  /** Jour courant de l'utilisateur, 'YYYY-MM-DD'. */
  today(timezone: string, now = new Date()): string {
    try {
      return periodKeyFor('day', now, timezone);
    } catch {
      return periodKeyFor('day', now, 'Europe/Paris');
    }
  }

  async remaining(userId: string, day: string): Promise<number> {
    const doc = await this.usage
      .findOne({ userId: new Types.ObjectId(userId), date: day })
      .select('count')
      .lean();
    return Math.max(0, LIMITS.voicePerDay - (doc?.count ?? 0));
  }

  /**
   * Réserve un récit de façon atomique. Renvoie false si le quota du jour est atteint.
   * L'upsert ne peut créer qu'un document par jour (index unique) : au-delà de la limite,
   * le filtre `count < max` ne trouve rien, l'upsert tente un doublon et échoue (E11000).
   */
  async take(userId: string, day: string): Promise<boolean> {
    try {
      await this.usage.updateOne(
        { userId: new Types.ObjectId(userId), date: day, count: { $lt: LIMITS.voicePerDay } },
        { $inc: { count: 1 } },
        { upsert: true },
      );
      return true;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return false;
      throw error;
    }
  }

  /** Rend un récit réservé quand le service a échoué : l'utilisateur ne paie pas une panne. */
  async refund(userId: string, day: string): Promise<void> {
    await this.usage.updateOne(
      { userId: new Types.ObjectId(userId), date: day, count: { $gt: 0 } },
      { $inc: { count: -1 } },
    );
  }
}
