import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  daysBetween,
  type DayGoalStats,
  type Horizon,
  isValidPeriodKey,
  LIMITS,
  PARENT_HORIZON,
  parentPeriodKey,
  type Progress,
  progressOf,
} from '@telos/shared';
import { type Model, Types } from 'mongoose';
import { MAX_RANGE_DAYS } from '../days/days.service.js';
import { toObjectId } from '../common/object-id.js';
import type { CreateGoalDto, ListGoalsQuery, UpdateGoalDto } from './dto/goal.dto.js';
import { Goal, type GoalDocument } from './goal.schema.js';

export const GOAL_NOT_FOUND = 'Objectif introuvable';
export const ESSENTIAL_LIMIT_REACHED = `Tu as déjà ${LIMITS.essentialMax} objectifs essentiels sur cette période`;
export const DAILY_LIMIT_REACHED = `Tu as atteint la limite de ${LIMITS.dailyGoalsMax} objectifs pour ce jour`;

@Injectable()
export class GoalsService {
  constructor(@InjectModel(Goal.name) private readonly goals: Model<Goal>) {}

  async list(userId: string, query: ListGoalsQuery): Promise<GoalDocument[]> {
    const filter: Record<string, unknown> = { userId };
    if (query.parentId) filter.parentId = query.parentId;
    if (query.horizon && query.periodKey) {
      filter.horizon = query.horizon;
      filter.periodKey = query.periodKey;
    }
    if (!query.parentId && !query.periodKey) {
      throw new BadRequestException('Indique horizon et periodKey, ou parentId');
    }
    // Les essentiels d'abord, puis l'ordre de création.
    return this.goals.find(filter).sort({ essential: -1, order: 1, createdAt: 1 }).exec();
  }

  async findOwned(userId: string, id: string): Promise<GoalDocument> {
    const _id = toObjectId(id);
    const goal = _id ? await this.goals.findOne({ _id, userId }).exec() : null;
    if (!goal) throw new NotFoundException(GOAL_NOT_FOUND);
    return goal;
  }

  async create(userId: string, dto: CreateGoalDto): Promise<GoalDocument> {
    if (dto.parentId) await this.assertParent(userId, dto.horizon, dto.periodKey, dto.parentId);
    await this.assertRoom(userId, dto.horizon, dto.periodKey);
    if (dto.essential) await this.assertEssentialRoom(userId, dto.horizon, dto.periodKey);
    const last = await this.goals
      .findOne({ userId, horizon: dto.horizon, periodKey: dto.periodKey })
      .sort({ order: -1 })
      .select('order')
      .exec();
    return this.goals.create({
      userId: new Types.ObjectId(userId),
      title: dto.title,
      ...(dto.description ? { description: dto.description } : {}),
      horizon: dto.horizon,
      periodKey: dto.periodKey,
      ...(dto.parentId ? { parentId: new Types.ObjectId(dto.parentId) } : {}),
      essential: dto.essential ?? false,
      order: last ? last.order + 1 : 0,
    });
  }

  async update(userId: string, id: string, dto: UpdateGoalDto): Promise<GoalDocument> {
    const goal = await this.findOwned(userId, id);

    if (dto.periodKey !== undefined && dto.periodKey !== goal.periodKey) {
      if (!isValidPeriodKey(goal.horizon, dto.periodKey)) {
        throw new BadRequestException(['periodKey ne correspond pas à l’horizon de l’objectif']);
      }
      await this.assertRoom(userId, goal.horizon, dto.periodKey);
      if (goal.essential && dto.essential !== false) {
        await this.assertEssentialRoom(userId, goal.horizon, dto.periodKey, goal._id);
      }
      goal.periodKey = dto.periodKey;
      // Le parent ne suit pas si l'objectif change de période parente.
      if (dto.parentId === undefined && goal.parentId) {
        const parent = await this.goals.findOne({ _id: goal.parentId, userId }).exec();
        if (!parent || parent.periodKey !== parentPeriodKey(goal.periodKey))
          goal.parentId = undefined;
      }
    }

    if (dto.parentId === null) {
      goal.parentId = undefined;
    } else if (dto.parentId !== undefined) {
      await this.assertParent(userId, goal.horizon, goal.periodKey, dto.parentId);
      goal.parentId = new Types.ObjectId(dto.parentId);
    }

    if (dto.title !== undefined) goal.title = dto.title;
    if (dto.description !== undefined) goal.description = dto.description || undefined;
    if (dto.order !== undefined) goal.order = dto.order;
    if (dto.essential !== undefined && dto.essential !== goal.essential) {
      if (dto.essential) {
        await this.assertEssentialRoom(userId, goal.horizon, goal.periodKey, goal._id);
      }
      goal.essential = dto.essential;
    }
    if (dto.done !== undefined && dto.done !== goal.done) {
      goal.done = dto.done;
      goal.doneAt = dto.done ? new Date() : undefined;
    }
    return goal.save();
  }

  /** Supprime l'objectif ; ses sous-objectifs sont conservés mais détachés. */
  async remove(userId: string, id: string): Promise<void> {
    const goal = await this.findOwned(userId, id);
    await goal.deleteOne();
    await this.goals.updateMany({ userId, parentId: goal._id }, { $unset: { parentId: 1 } }).exec();
  }

  async progress(userId: string, horizon: Horizon, periodKey: string): Promise<Progress> {
    const goals = await this.goals
      .find({ userId, horizon, periodKey })
      .select('done')
      .lean()
      .exec();
    return progressOf(goals);
  }

  /** Objectifs du jour comptés par date (total et cochés), pour les corrélations et le wrap. */
  async dailyStats(userId: string, from: string, to: string): Promise<DayGoalStats[]> {
    const span = daysBetween(from, to);
    if (span < 0) throw new BadRequestException(['from doit précéder to']);
    if (span >= MAX_RANGE_DAYS) {
      throw new BadRequestException([`La plage ne peut pas dépasser ${MAX_RANGE_DAYS} jours`]);
    }
    const rows = await this.goals
      .aggregate<{ _id: string; total: number; done: number }>([
        {
          $match: {
            userId: new Types.ObjectId(userId),
            horizon: 'day',
            periodKey: { $gte: from, $lte: to },
          },
        },
        {
          $group: {
            _id: '$periodKey',
            total: { $sum: 1 },
            done: { $sum: { $cond: ['$done', 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .exec();
    return rows.map((r) => ({ date: r._id, total: r.total, done: r.done }));
  }

  /** Le parent doit appartenir à l'utilisateur, à l'horizon supérieur et à la période parente. */
  private async assertParent(
    userId: string,
    horizon: Horizon,
    periodKey: string,
    parentId: string,
  ): Promise<void> {
    const expectedHorizon = PARENT_HORIZON[horizon];
    if (!expectedHorizon) {
      throw new BadRequestException(['Un objectif annuel ne peut pas avoir de parent']);
    }
    const parent = await this.goals.findOne({ _id: parentId, userId }).exec();
    if (!parent) throw new NotFoundException('Objectif parent introuvable');
    if (parent.horizon !== expectedHorizon || parent.periodKey !== parentPeriodKey(periodKey)) {
      throw new BadRequestException([
        horizon === 'day'
          ? 'Un objectif du jour se rattache à un objectif du même mois'
          : 'Un objectif du mois se rattache à un objectif de la même année',
      ]);
    }
  }

  /** 3 essentiels au plus par période : au-delà, plus rien n'est essentiel. */
  private async assertEssentialRoom(
    userId: string,
    horizon: Horizon,
    periodKey: string,
    except?: Types.ObjectId,
  ): Promise<void> {
    const count = await this.goals
      .countDocuments({
        userId,
        horizon,
        periodKey,
        essential: true,
        ...(except ? { _id: { $ne: except } } : {}),
      })
      .exec();
    if (count >= LIMITS.essentialMax) {
      throw new UnprocessableEntityException(ESSENTIAL_LIMIT_REACHED);
    }
  }

  /** Plafond technique d'objectifs par jour (le compagnon prévient dès 5, côté app). */
  private async assertRoom(userId: string, horizon: Horizon, periodKey: string): Promise<void> {
    if (horizon !== 'day') return;
    const count = await this.goals.countDocuments({ userId, horizon, periodKey }).exec();
    if (count >= LIMITS.dailyGoalsMax) throw new UnprocessableEntityException(DAILY_LIMIT_REACHED);
  }
}
