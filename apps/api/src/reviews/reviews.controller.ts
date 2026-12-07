import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import type { MonthReview as PublicMonthReview } from '@telos/shared';
import { type AuthenticatedUser, CurrentUser } from '../common/current-user.decorator.js';
import { PeriodKeyPipe } from '../common/period-key.js';
import { PutReviewDto } from './dto/review.dto.js';
import { toPublicMonthReview } from './month-review.mapper.js';
import { ReviewsService } from './reviews.service.js';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get(':month')
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('month', new PeriodKeyPipe('month')) month: string,
  ): Promise<PublicMonthReview> {
    return toPublicMonthReview(await this.reviews.get(user.id, month));
  }

  @Put(':month')
  async put(
    @CurrentUser() user: AuthenticatedUser,
    @Param('month', new PeriodKeyPipe('month')) month: string,
    @Body() body: PutReviewDto,
  ): Promise<PublicMonthReview> {
    return toPublicMonthReview(await this.reviews.put(user.id, month, body));
  }
}
