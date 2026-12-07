import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DayEntry, DayEntrySchema } from '../days/day-entry.schema.js';
import { Goal, GoalSchema } from '../goals/goal.schema.js';
import { MonthReview, MonthReviewSchema } from '../reviews/month-review.schema.js';
import { User, UserSchema } from '../users/user.schema.js';
import { Device, DeviceSchema } from './device.schema.js';
import { DevicesController } from './devices.controller.js';
import { PushController } from './push.controller.js';
import { PushSender } from './push-sender.js';
import { PushService } from './push.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Device.name, schema: DeviceSchema },
      { name: User.name, schema: UserSchema },
      { name: Goal.name, schema: GoalSchema },
      { name: DayEntry.name, schema: DayEntrySchema },
      { name: MonthReview.name, schema: MonthReviewSchema },
    ]),
  ],
  controllers: [DevicesController, PushController],
  providers: [PushService, PushSender],
  exports: [PushService],
})
export class PushModule {}
