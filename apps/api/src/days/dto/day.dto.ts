import { DAY_ENTRY_SOURCES, type DayEntrySource, LIMITS, type Mood, MOODS } from '@telos/shared';
import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsPeriodKey } from '../../common/period-key.js';
import { Trim } from '../../common/trim.js';

export class PutDayDto {
  @Type(() => Number)
  @IsIn(MOODS, { message: 'mood doit être un entier de 1 à 5' })
  mood: Mood;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(LIMITS.dayNoteMax)
  note?: string;

  @IsOptional()
  @IsIn(DAY_ENTRY_SOURCES)
  source?: DayEntrySource;
}

export class DaysRangeQuery {
  @IsPeriodKey('day')
  from: string;

  @IsPeriodKey('day')
  to: string;
}
