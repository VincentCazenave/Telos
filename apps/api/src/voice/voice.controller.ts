import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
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
import { type AudioFile, VoiceClient } from './voice.client.js';
import { extractionPrompt, sanitizeProposal } from './voice-extract.js';

class VoiceEveningDto {
  @IsString()
  @IsPeriodKey('day')
  date: string;
}

const AUDIO_TYPES = /^audio\/(mp4|m4a|x-m4a|aac|mpeg|mp3|webm|ogg|wav|x-wav)(;.*)?$/;

/** Saisie vocale du soir : l'audio est transcrit puis analysé, jamais stocké. */
@Controller('voice')
export class VoiceController {
  constructor(
    private readonly voice: VoiceClient,
    @InjectModel(Goal.name) private readonly goals: Model<Goal>,
  ) {}

  @Get('status')
  status(): VoiceStatus {
    return { enabled: this.voice.enabled };
  }

  /** Coûteux : 10 récits par minute et par IP au plus. */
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
    const docs = await this.goals
      .find({ userId: new Types.ObjectId(user.id), horizon: 'day', periodKey: body.date })
      .select('title done')
      .lean();
    const goals = docs.map((g) => ({ id: g._id.toString(), title: g.title, done: g.done }));
    const transcript = await this.voice.transcribe(audio);
    if (!transcript) return sanitizeProposal(null, '', goals);
    const raw = await this.voice.extract(extractionPrompt(goals), transcript);
    return sanitizeProposal(raw, transcript, goals);
  }
}
