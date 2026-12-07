import { timingSafeEqual } from 'node:crypto';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Public } from '../common/public.decorator.js';
import type { Env } from '../config/env.js';
import { TickDto } from './device.dto.js';
import { PushService, type TickReport } from './push.service.js';

const same = (a: string, b: string): boolean =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Appelée toutes les 15 minutes par le déclencheur CRON de Scaleway. */
@Public()
@Controller('push')
export class PushController {
  constructor(
    private readonly push: PushService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Post('tick')
  @HttpCode(HttpStatus.OK)
  tick(@Body() body: TickDto): Promise<TickReport> {
    const secret = this.config.get('PUSH_CRON_SECRET', { infer: true });
    if (!secret) throw new ServiceUnavailableException('Push désactivé');
    if (!same(body.secret, secret)) throw new UnauthorizedException();
    return this.push.tick();
  }
}
