import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DayEntry, DayEntrySchema } from '../days/day-entry.schema.js';
import { Goal, GoalSchema } from '../goals/goal.schema.js';
import { MonthReview, MonthReviewSchema } from '../reviews/month-review.schema.js';
import { UsersModule } from '../users/users.module.js';
import { ExportController } from './export.controller.js';
import { WrapController } from './wrap.controller.js';
import { WrapService } from './wrap.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Goal.name, schema: GoalSchema },
      { name: DayEntry.name, schema: DayEntrySchema },
      { name: MonthReview.name, schema: MonthReviewSchema },
    ]),
    UsersModule,
  ],
  controllers: [WrapController, ExportController],
  providers: [WrapService],
})
export class WrapModule {}
