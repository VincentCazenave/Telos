import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthTokens } from '@telos/shared';
import { Public } from '../common/public.decorator.js';
import { type AuthResult, AuthService, type SocialAuthResult } from './auth.service.js';
import {
  ForgotPasswordDto,
  LoginDto,
  RefreshDto,
  RegisterDto,
  ResetPasswordDto,
  SocialLoginDto,
} from './dto/auth.dto.js';
import { PasswordResetService } from './password-reset.service.js';

/** Limite par minute et par IP, contre le bourrage d'identifiants (AUTH_RATE_LIMIT). */
const authLimit = (): number => Number(process.env.AUTH_RATE_LIMIT ?? 10) || 10;

@Public()
@Throttle({ default: { limit: authLimit, ttl: 60_000 } })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly passwords: PasswordResetService,
  ) {}

  /** Envoie un code par email. Répond 204 même si l'email est inconnu. */
  @Post('password/forgot')
  @HttpCode(HttpStatus.NO_CONTENT)
  async forgot(@Body() body: ForgotPasswordDto): Promise<void> {
    await this.passwords.request(body.email);
  }

  /** Code + nouveau mot de passe : les autres sessions sont fermées, une nouvelle est ouverte. */
  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  async reset(@Body() body: ResetPasswordDto): Promise<AuthResult> {
    const userId = await this.passwords.reset(body.email, body.code, body.password);
    return this.auth.signIn(userId);
  }

  @Post('register')
  register(@Body() body: RegisterDto): Promise<AuthResult> {
    return this.auth.register(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() body: LoginDto): Promise<AuthResult> {
    return this.auth.login(body);
  }

  /** Connexion ou inscription avec le jeton d'identité Google ou Apple. */
  @Post('social')
  @HttpCode(HttpStatus.OK)
  social(@Body() body: SocialLoginDto): Promise<SocialAuthResult> {
    return this.auth.social(body);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() body: RefreshDto): Promise<AuthTokens> {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Body() body: RefreshDto): Promise<void> {
    await this.auth.logout(body.refreshToken);
  }
}
