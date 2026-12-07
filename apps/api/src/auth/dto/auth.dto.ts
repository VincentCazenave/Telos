import { AUTH_PROVIDERS, type AuthProvider, LIMITS } from '@telos/shared';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';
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

/**
 * Connexion avec Google ou Apple. Le profil (compagnon, rappels…) choisi pendant
 * l'onboarding n'est appliqué qu'à la création du compte.
 */
export class SocialLoginDto extends ProfileDto {
  @IsIn(AUTH_PROVIDERS)
  provider: AuthProvider;

  @IsString()
  @MinLength(20)
  @MaxLength(4096)
  idToken: string;
}

export class ForgotPasswordDto {
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Email invalide' })
  @MaxLength(254)
  email: string;
}

export class ResetPasswordDto extends ForgotPasswordDto {
  @Matches(new RegExp(`^\\d{${LIMITS.resetCodeLength}}$`), {
    message: `Le code fait ${LIMITS.resetCodeLength} chiffres`,
  })
  code: string;

  @IsString()
  @MinLength(LIMITS.passwordMin, {
    message: `Le mot de passe doit faire au moins ${LIMITS.passwordMin} caractères`,
  })
  @MaxLength(128)
  password: string;
}
