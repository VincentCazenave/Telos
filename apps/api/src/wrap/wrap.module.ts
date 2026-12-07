import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DayEntry, DayEntrySchema } from '../days/day-entry.schema.js';
import { Goal, GoalSchema } from '../goals/goal.schema.js';
import { MonthReview, MonthReviewSchema } from '../reviews/month-review.schema.js';
import { WrapController } from './wrap.controller.js';
import { WrapService } from './wrap.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Goal.name, schema: GoalSchema },
      { name: DayEntry.name, schema: DayEntrySchema },
      { name: MonthReview.name, schema: MonthReviewSchema },
    ]),
  ],
  controllers: [WrapController],
  providers: [WrapService],
})
export class WrapModule {}
