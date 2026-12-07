import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DayEntry, DayEntrySchema } from './day-entry.schema.js';
import { DaysController } from './days.controller.js';
import { DaysService } from './days.service.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: DayEntry.name, schema: DayEntrySchema }])],
  controllers: [DaysController],
  providers: [DaysService],
})
export class DaysModule {}
