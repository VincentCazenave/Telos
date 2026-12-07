import { LIMITS } from '@telos/shared';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { ProfileDto } from '../../users/dto/profile.dto.js';

const normalizeEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto extends ProfileDto {
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Email invalide' })
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(LIMITS.passwordMin, {
    message: `Le mot de passe doit faire au moins ${LIMITS.passwordMin} caractères`,
  })
  @MaxLength(128)
  password: string;
}

export class LoginDto {
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Email invalide' })
  email: string;

  @IsString()
  @MaxLength(128)
  password: string;
}

export class RefreshDto {
  @IsString()
  @MaxLength(200)
  refreshToken: string;
}
