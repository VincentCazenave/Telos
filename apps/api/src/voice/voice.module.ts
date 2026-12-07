import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Goal, GoalSchema } from '../goals/goal.schema.js';
import { VoiceClient } from './voice.client.js';
import { VoiceController } from './voice.controller.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: Goal.name, schema: GoalSchema }])],
  controllers: [VoiceController],
  providers: [VoiceClient],
})
export class VoiceModule {}
