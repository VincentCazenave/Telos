import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { DayGoalStats, Goal as PublicGoal, Progress } from '@telos/shared';
import { type AuthenticatedUser, CurrentUser } from '../common/current-user.decorator.js';
import { DaysRangeQuery } from '../days/dto/day.dto.js';
import { CreateGoalDto, ListGoalsQuery, ProgressQuery, UpdateGoalDto } from './dto/goal.dto.js';
import { toPublicGoal } from './goal.mapper.js';
import { GoalsService } from './goals.service.js';

@Controller()
export class GoalsController {
  constructor(private readonly goals: GoalsService) {}

  @Get('goals')
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListGoalsQuery,
  ): Promise<PublicGoal[]> {
    return (await this.goals.list(user.id, query)).map(toPublicGoal);
  }

  /** Objectifs du jour comptés par date, sur 366 jours au plus. */
  @Get('goals/daily')
  daily(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DaysRangeQuery,
  ): Promise<DayGoalStats[]> {
    return this.goals.dailyStats(user.id, query.from, query.to);
  }

  @Post('goals')
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateGoalDto,
  ): Promise<PublicGoal> {
    return toPublicGoal(await this.goals.create(user.id, body));
  }

  @Patch('goals/:id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: UpdateGoalDto,
  ): Promise<PublicGoal> {
    return toPublicGoal(await this.goals.update(user.id, id, body));
  }

  @Delete('goals/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<void> {
    await this.goals.remove(user.id, id);
  }

  @Get('progress')
  progress(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ProgressQuery,
  ): Promise<Progress> {
    return this.goals.progress(user.id, query.horizon, query.periodKey);
  }
}
