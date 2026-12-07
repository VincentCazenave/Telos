import { Controller, Get, Header } from '@nestjs/common';
import type { AccountExport } from '@telos/shared';
import { type AuthenticatedUser, CurrentUser } from '../common/current-user.decorator.js';
import { toPublicUser } from '../users/user.mapper.js';
import { UsersService } from '../users/users.service.js';
import { WrapService } from './wrap.service.js';

@Controller('me')
export class ExportController {
  constructor(
    private readonly data: WrapService,
    private readonly users: UsersService,
  ) {}

  /** Toutes les données du compte en JSON (droit d'accès et portabilité RGPD). */
  @Get('export')
  @Header('Cache-Control', 'no-store')
  async export(@CurrentUser() current: AuthenticatedUser): Promise<AccountExport> {
    const [user, all] = await Promise.all([
      this.users.findById(current.id),
      this.data.all(current.id),
    ]);
    return {
      format: 'telos-export',
      version: 1,
      exportedAt: new Date().toISOString(),
      user: toPublicUser(user),
      ...all,
    };
  }
}
