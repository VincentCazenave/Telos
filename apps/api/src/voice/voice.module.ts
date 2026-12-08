import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Goal, GoalSchema } from '../goals/goal.schema.js';
import { User, UserSchema } from '../users/user.schema.js';
import { VoiceClient } from './voice.client.js';
import { VoiceController } from './voice.controller.js';
import { VoiceQuota } from './voice-quota.service.js';
import { VoiceUsage, VoiceUsageSchema } from './voice-usage.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Goal.name, schema: GoalSchema },
      { name: User.name, schema: UserSchema },
      { name: VoiceUsage.name, schema: VoiceUsageSchema },
    ]),
  ],
  controllers: [VoiceController],
  providers: [VoiceClient, VoiceQuota],
})
export class VoiceModule {}
