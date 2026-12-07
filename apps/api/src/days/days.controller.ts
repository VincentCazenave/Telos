import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import type { DayEntry as PublicDayEntry } from '@telos/shared';
import { type AuthenticatedUser, CurrentUser } from '../common/current-user.decorator.js';
import { PeriodKeyPipe } from '../common/period-key.js';
import { toPublicDayEntry } from './day-entry.mapper.js';
import { DaysService } from './days.service.js';
import { DaysRangeQuery, PutDayDto } from './dto/day.dto.js';

@Controller('days')
export class DaysController {
  constructor(private readonly days: DaysService) {}

  @Get()
  async range(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DaysRangeQuery,
  ): Promise<PublicDayEntry[]> {
    return (await this.days.range(user.id, query.from, query.to)).map(toPublicDayEntry);
  }

  @Put(':date')
  async put(
    @CurrentUser() user: AuthenticatedUser,
    @Param('date', new PeriodKeyPipe('day')) date: string,
    @Body() body: PutDayDto,
  ): Promise<PublicDayEntry> {
    return toPublicDayEntry(await this.days.put(user.id, date, body));
  }
}
