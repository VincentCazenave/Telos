import { LIMITS } from '@telos/shared';
import { ArrayMaxSize, IsArray, IsString, MaxLength, MinLength } from 'class-validator';
import { TrimEach } from '../../common/trim.js';

const EMPTY_LINE = 'Une ligne du bilan ne peut pas être vide';

export class PutReviewDto {
  @TrimEach()
  @IsArray()
  @ArrayMaxSize(LIMITS.reviewItemsMax)
  @IsString({ each: true })
  @MinLength(1, { each: true, message: EMPTY_LINE })
  @MaxLength(LIMITS.reviewItemMax, { each: true })
  plus: string[];

  @TrimEach()
  @IsArray()
  @ArrayMaxSize(LIMITS.reviewItemsMax)
  @IsString({ each: true })
  @MinLength(1, { each: true, message: EMPTY_LINE })
  @MaxLength(LIMITS.reviewItemMax, { each: true })
  minus: string[];
}
