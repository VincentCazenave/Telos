import { type Horizon, HORIZONS, LIMITS } from '@telos/shared';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsPeriodKey } from '../../common/period-key.js';
import { Trim } from '../../common/trim.js';

const TITLE_REQUIRED = 'Le titre est obligatoire';

export class CreateGoalDto {
  @Trim()
  @IsString()
  @MinLength(1, { message: TITLE_REQUIRED })
  @MaxLength(LIMITS.goalTitleMax)
  title: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(LIMITS.goalDescriptionMax)
  description?: string;

  @IsIn(HORIZONS)
  horizon: Horizon;

  @IsPeriodKey((dto) => dto.horizon)
  periodKey: string;

  @IsOptional()
  @IsMongoId({ message: 'parentId invalide' })
  parentId?: string;

  @IsOptional()
  @IsBoolean()
  essential?: boolean;
}

export class UpdateGoalDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(1, { message: TITLE_REQUIRED })
  @MaxLength(LIMITS.goalTitleMax)
  title?: string;

  /** Chaîne vide ou null pour effacer la description. */
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(LIMITS.goalDescriptionMax)
  description?: string | null;

  @IsOptional()
  @IsBoolean()
  done?: boolean;

  @IsOptional()
  @IsBoolean()
  essential?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000)
  order?: number;

  /** Déplacer l'objectif (ex. reporter à demain), dans le même horizon. */
  @IsOptional()
  @IsString()
  periodKey?: string;

  /** null pour détacher l'objectif de son parent. */
  @ValidateIf((_o, v) => v !== null && v !== undefined)
  @IsMongoId({ message: 'parentId invalide' })
  parentId?: string | null;
}

export class ListGoalsQuery {
  @IsOptional()
  @IsIn(HORIZONS)
  horizon?: Horizon;

  @ValidateIf((dto: ListGoalsQuery) => dto.horizon !== undefined || dto.periodKey !== undefined)
  @IsPeriodKey((dto) => dto.horizon)
  periodKey?: string;

  @IsOptional()
  @IsMongoId({ message: 'parentId invalide' })
  parentId?: string;
}

export class ProgressQuery {
  @IsIn(HORIZONS)
  horizon: Horizon;

  @IsPeriodKey((dto) => dto.horizon)
  periodKey: string;
}
