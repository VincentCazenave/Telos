import { Controller, Get, Param } from '@nestjs/common';
import type { YearData } from '@telos/shared';
import { type AuthenticatedUser, CurrentUser } from '../common/current-user.decorator.js';
import { PeriodKeyPipe } from '../common/period-key.js';
import { WrapService } from './wrap.service.js';

@Controller('wrap')
export class WrapController {
  constructor(private readonly wrap: WrapService) {}

  /** Objectifs, humeurs et bilans d'une année, pour le wrap annuel. */
  @Get(':year')
  year(
    @CurrentUser() user: AuthenticatedUser,
    @Param('year', new PeriodKeyPipe('year')) year: string,
  ): Promise<YearData> {
    return this.wrap.year(user.id, year);
  }
}
