import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { AccountExport, YearData } from '@telos/shared';
import { type Model, Types } from 'mongoose';
import { DayEntry } from '../days/day-entry.schema.js';
import { toPublicDayEntry } from '../days/day-entry.mapper.js';
import { Goal } from '../goals/goal.schema.js';
import { toPublicGoal } from '../goals/goal.mapper.js';
import { MonthReview } from '../reviews/month-review.schema.js';
import { toPublicMonthReview } from '../reviews/month-review.mapper.js';

/**
 * Données brutes d'une année pour le wrap annuel, en une requête. Le calcul
 * (séries, moyennes, meilleur mois…) est fait sur le téléphone, avec `computeWrap`.
 */
@Injectable()
export class WrapService {
  constructor(
    @InjectModel(Goal.name) private readonly goals: Model<Goal>,
    @InjectModel(DayEntry.name) private readonly days: Model<DayEntry>,
    @InjectModel(MonthReview.name) private readonly reviews: Model<MonthReview>,
  ) {}

  async year(userId: string, year: string): Promise<YearData> {
    const owner = new Types.ObjectId(userId);
    const next = String(Number(year) + 1);
    // Les clés 'YYYY', 'YYYY-MM' et 'YYYY-MM-DD' de l'année sont toutes dans [year, year+1[.
    const inYear = { $gte: year, $lt: next };
    const [goals, days, reviews] = await Promise.all([
      this.goals.find({ userId: owner, periodKey: inYear }).sort({ periodKey: 1, order: 1 }).exec(),
      this.days.find({ userId: owner, date: inYear }).sort({ date: 1 }).exec(),
      this.reviews.find({ userId: owner, month: inYear }).sort({ month: 1 }).exec(),
    ]);
    return {
      year,
      goals: goals.map(toPublicGoal),
      days: days.map(toPublicDayEntry),
      reviews: reviews.map(toPublicMonthReview),
    };
  }

  /** Toutes les données d'un compte, pour l'export. */
  async all(userId: string): Promise<Pick<AccountExport, 'goals' | 'days' | 'reviews'>> {
    const owner = new Types.ObjectId(userId);
    const [goals, days, reviews] = await Promise.all([
      this.goals.find({ userId: owner }).sort({ periodKey: 1, order: 1 }).exec(),
      this.days.find({ userId: owner }).sort({ date: 1 }).exec(),
      this.reviews.find({ userId: owner }).sort({ month: 1 }).exec(),
    ]);
    return {
      goals: goals.map(toPublicGoal),
      days: days.map(toPublicDayEntry),
      reviews: reviews.map(toPublicMonthReview),
    };
  }
}
