import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpException,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  ServiceUnavailableException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { InjectModel } from '@nestjs/mongoose';
import { LIMITS, type VoiceEveningProposal, type VoiceStatus } from '@telos/shared';
import { IsString } from 'class-validator';
import { type Model, Types } from 'mongoose';
import { type AuthenticatedUser, CurrentUser } from '../common/current-user.decorator.js';
import { IsPeriodKey } from '../common/period-key.js';
import { Goal } from '../goals/goal.schema.js';
import { User } from '../users/user.schema.js';
import { type AudioFile, VoiceClient } from './voice.client.js';
import { VoiceQuota } from './voice-quota.service.js';
import { extractionPrompt, sanitizeProposal } from './voice-extract.js';

class VoiceEveningDto {
  @IsString()
  @IsPeriodKey('day')
  date: string;
}

const AUDIO_TYPES = /^audio\/(mp4|m4a|x-m4a|aac|mpeg|mp3|webm|ogg|wav|x-wav)(;.*)?$/;

/**
 * Saisie vocale du soir, réservée à la version premium : l'audio est transcrit puis analysé,
 * jamais stocké. `LIMITS.voicePerDay` récits par jour au plus, comptés dans le fuseau de
 * l'utilisateur ; la durée (`LIMITS.voiceMaxSeconds`) est bornée par l'app, la taille ici.
 */
@Controller('voice')
export class VoiceController {
  constructor(
    private readonly voice: VoiceClient,
    private readonly quota: VoiceQuota,
    @InjectModel(Goal.name) private readonly goals: Model<Goal>,
    @InjectModel(User.name) private readonly users: Model<User>,
  ) {}

  @Get('status')
  async status(@CurrentUser() user: AuthenticatedUser): Promise<VoiceStatus> {
    const account = await this.account(user.id);
    const premium = account.plan === 'premium';
    const remainingToday = premium
      ? await this.quota.remaining(user.id, this.quota.today(account.timezone))
      : 0;
    return { enabled: this.voice.enabled, premium, remainingToday };
  }

  /** Coûteux : 10 appels par minute et par IP au plus, en plus du quota quotidien. */
  @Post('evening')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('audio', { limits: { fileSize: LIMITS.voiceMaxBytes } }))
  async evening(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() audio: AudioFile | undefined,
    @Body() body: VoiceEveningDto,
  ): Promise<VoiceEveningProposal> {
    if (!this.voice.enabled) {
      throw new ServiceUnavailableException('La saisie vocale n’est pas encore disponible');
    }
    if (!audio?.size || !AUDIO_TYPES.test(audio.mimetype)) {
      throw new BadRequestException(['Enregistrement audio manquant ou format non pris en charge']);
    }
    const account = await this.account(user.id);
    if (account.plan !== 'premium') {
      throw new ForbiddenException('La saisie vocale est réservée à la version premium');
    }
    const day = this.quota.today(account.timezone);
    if (!(await this.quota.take(user.id, day))) {
      throw new HttpException(
        `Tu as utilisé tes ${LIMITS.voicePerDay} récits vocaux du jour. Reviens demain !`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    try {
      const proposal = await this.analyse(user.id, body.date, audio);
      // Rien d'entendu : le récit ne compte pas.
      if (!proposal.transcript) await this.quota.refund(user.id, day);
      return proposal;
    } catch (error) {
      await this.quota.refund(user.id, day);
      throw error;
    }
  }

  private async account(id: string): Promise<Pick<User, 'plan' | 'timezone'>> {
    const account = await this.users.findById(id).select('plan timezone').lean();
    if (!account) throw new NotFoundException('Utilisateur introuvable');
    return { plan: account.plan ?? 'free', timezone: account.timezone };
  }

  private async analyse(
    userId: string,
    date: string,
    audio: AudioFile,
  ): Promise<VoiceEveningProposal> {
    const docs = await this.goals
      .find({ userId: new Types.ObjectId(userId), horizon: 'day', periodKey: date })
      .select('title done')
      .lean();
    const goals = docs.map((g) => ({ id: g._id.toString(), title: g.title, done: g.done }));
    const transcript = await this.voice.transcribe(audio);
    if (!transcript) return sanitizeProposal(null, '', goals);
    const raw = await this.voice.extract(extractionPrompt(goals), transcript);
    return sanitizeProposal(raw, transcript, goals);
  }
}
