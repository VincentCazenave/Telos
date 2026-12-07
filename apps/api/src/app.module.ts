import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { type Env, validateEnv } from './config/env.js';
import { DaysModule } from './days/days.module.js';
import { GoalsModule } from './goals/goals.module.js';
import { LegalController } from './legal/legal.controller.js';
import { HealthController } from './health/health.controller.js';
import { PushModule } from './push/push.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { UsersModule } from './users/users.module.js';
import { VoiceModule } from './voice/voice.module.js';
import { WrapModule } from './wrap/wrap.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        uri: config.get('MONGODB_URI', { infer: true }),
        autoIndex: true,
      }),
    }),
    // Limite globale large ; les routes /auth ont leur propre limite (voir AuthController).
    ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60_000, limit: 120 }] }),
    UsersModule,
    AuthModule,
    GoalsModule,
    DaysModule,
    ReviewsModule,
    WrapModule,
    PushModule,
    VoiceModule,
  ],
  controllers: [HealthController, LegalController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
