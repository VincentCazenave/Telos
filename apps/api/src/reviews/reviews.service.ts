import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model, Types } from 'mongoose';
import type { PutReviewDto } from './dto/review.dto.js';
import { MonthReview, type MonthReviewDocument } from './month-review.schema.js';

export const REVIEW_NOT_FOUND = 'Pas encore de bilan pour ce mois';

@Injectable()
export class ReviewsService {
  constructor(@InjectModel(MonthReview.name) private readonly reviews: Model<MonthReview>) {}

  /** 404 tant que le bilan n'est pas écrit : l'app le préremplit à partir des objectifs. */
  async get(userId: string, month: string): Promise<MonthReviewDocument> {
    const review = await this.reviews.findOne({ userId, month }).exec();
    if (!review) throw new NotFoundException(REVIEW_NOT_FOUND);
    return review;
  }

  async put(userId: string, month: string, dto: PutReviewDto): Promise<MonthReviewDocument> {
    return this.reviews
      .findOneAndUpdate(
        { userId: new Types.ObjectId(userId), month },
        { $set: { plus: dto.plus, minus: dto.minus } },
        { upsert: true, returnDocument: 'after', runValidators: true },
      )
      .exec();
  }
}
