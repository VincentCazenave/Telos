import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import type { AuthTokens, User as PublicUser } from '@telos/shared';
import * as argon2 from 'argon2';
import { type Model, Types } from 'mongoose';
import type { Env } from '../config/env.js';
import { toPublicUser } from '../users/user.mapper.js';
import { User } from '../users/user.schema.js';
import type { LoginDto, RegisterDto } from './dto/auth.dto.js';
import { RefreshToken } from './refresh-token.schema.js';
import {
  formatRefreshToken,
  hashSecret,
  newRefreshSecret,
  parseRefreshToken,
  secretMatches,
} from './refresh-token.util.js';

export interface AuthResult extends AuthTokens {
  user: PublicUser;
}

const INVALID_CREDENTIALS = 'Email ou mot de passe incorrect';
const INVALID_REFRESH = 'Session expirée, reconnecte-toi';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(RefreshToken.name) private readonly refreshTokens: Model<RefreshToken>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async register({ password, ...profile }: RegisterDto): Promise<AuthResult> {
    if (await this.users.exists({ email: profile.email })) {
      throw new ConflictException('Un compte existe déjà avec cet email');
    }
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    const user = await this.users.create({ ...profile, passwordHash });
    return this.issue(user._id, toPublicUser(user));
  }

  async login({ email, password }: LoginDto): Promise<AuthResult> {
    const user = await this.users.findOne({ email }).select('+passwordHash').exec();
    const valid = user ? await argon2.verify(user.passwordHash, password) : false;
    if (!user || !valid) throw new UnauthorizedException(INVALID_CREDENTIALS);
    return this.issue(user._id, toPublicUser(user));
  }

  /** Rotation : l'ancien jeton est supprimé, un nouveau couple est émis. */
  async refresh(token: string): Promise<AuthTokens> {
    const stored = await this.consume(token);
    if (!stored) throw new UnauthorizedException(INVALID_REFRESH);
    if (!(await this.users.exists({ _id: stored.userId }))) {
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    return this.tokens(stored.userId);
  }

  async logout(token: string): Promise<void> {
    await this.consume(token);
  }

  private async consume(token: string): Promise<{ userId: Types.ObjectId } | null> {
    const parsed = parseRefreshToken(token);
    if (!parsed) return null;
    const doc = await this.refreshTokens.findOneAndDelete({ _id: parsed.id }).exec();
    if (!doc || doc.expiresAt.getTime() <= Date.now()) return null;
    if (!secretMatches(parsed.secret, doc.tokenHash)) return null;
    return { userId: doc.userId };
  }

  private async issue(userId: Types.ObjectId, user: PublicUser): Promise<AuthResult> {
    return { ...(await this.tokens(userId)), user };
  }

  private async tokens(userId: Types.ObjectId): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: userId.toString() },
      { expiresIn: this.config.get('JWT_ACCESS_TTL', { infer: true }) },
    );
    const secret = newRefreshSecret();
    const days = this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true });
    const doc = await this.refreshTokens.create({
      userId,
      tokenHash: hashSecret(secret),
      expiresAt: new Date(Date.now() + days * 86_400_000),
    });
    return { accessToken, refreshToken: formatRefreshToken(doc._id.toString(), secret) };
  }
}
