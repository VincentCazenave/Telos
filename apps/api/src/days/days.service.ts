import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { daysBetween } from '@telos/shared';
import { type Model, Types } from 'mongoose';
import { DayEntry, type DayEntryDocument } from './day-entry.schema.js';
import type { PutDayDto } from './dto/day.dto.js';

/** Une année bissextile entière au plus, pour la grille de l'année. */
export const MAX_RANGE_DAYS = 366;

@Injectable()
export class DaysService {
  constructor(@InjectModel(DayEntry.name) private readonly days: Model<DayEntry>) {}

  async range(userId: string, from: string, to: string): Promise<DayEntryDocument[]> {
    const span = daysBetween(from, to);
    if (span < 0) throw new BadRequestException(['from doit précéder to']);
    if (span >= MAX_RANGE_DAYS) {
      throw new BadRequestException([`La plage ne peut pas dépasser ${MAX_RANGE_DAYS} jours`]);
    }
    // Les clés 'YYYY-MM-DD' se comparent dans l'ordre alphabétique = chronologique.
    return this.days
      .find({ userId, date: { $gte: from, $lte: to } })
      .sort({ date: 1 })
      .exec();
  }

  /** Crée ou remplace la saisie du jour. */
  async put(userId: string, date: string, dto: PutDayDto): Promise<DayEntryDocument> {
    const set = {
      mood: dto.mood,
      source: dto.source ?? 'manual',
      ...(dto.note ? { note: dto.note } : {}),
    };
    const entry = await this.days
      .findOneAndUpdate(
        { userId: new Types.ObjectId(userId), date },
        { $set: set, ...(dto.note ? {} : { $unset: { note: 1 } }) },
        { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
      )
      .exec();
    return entry;
  }
}
