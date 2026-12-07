import {
  COMPANIONS,
  type CompanionId,
  THEME_PREFERENCES,
  type ThemePreference,
} from '@telos/shared';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsTimeZone,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class RemindersDto {
  @ValidateIf((_o, v) => v !== null)
  @Matches(HH_MM, { message: 'dayAt doit être une heure HH:mm ou null' })
  dayAt: string | null;

  @ValidateIf((_o, v) => v !== null)
  @Matches(HH_MM, { message: 'eveningAt doit être une heure HH:mm ou null' })
  eveningAt: string | null;

  @IsBoolean()
  monthEnabled: boolean;
}

/** Champs de profil modifiables, communs à l'inscription et à PATCH /me. */
export class ProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  name?: string;

  @IsOptional()
  @IsIn(COMPANIONS)
  companion?: CompanionId;

  @IsOptional()
  @IsIn(THEME_PREFERENCES)
  theme?: ThemePreference;

  @IsOptional()
  @ValidateNested()
  @Type(() => RemindersDto)
  reminders?: RemindersDto;

  @IsOptional()
  @IsTimeZone()
  timezone?: string;
}
