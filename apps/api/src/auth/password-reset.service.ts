import { randomInt } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { LIMITS } from '@telos/shared';
import * as argon2 from 'argon2';
import type { Model, Types } from 'mongoose';
import { Mailer } from '../mail/mailer.js';
import { User } from '../users/user.schema.js';
import { PasswordReset } from './password-reset.schema.js';
import { RefreshToken } from './refresh-token.schema.js';
import { hashSecret, secretMatches } from './refresh-token.util.js';

export const INVALID_CODE = 'Code incorrect ou expiré. Demande un nouveau code.';

/** Code à 6 chiffres, avec des zéros devant si besoin. */
export function newResetCode(): string {
  return String(randomInt(0, 10 ** LIMITS.resetCodeLength)).padStart(LIMITS.resetCodeLength, '0');
}

const codeHash = (userId: Types.ObjectId, code: string): string =>
  hashSecret(`${userId.toString()}:${code}`);

/**
 * Mot de passe oublié en deux temps : un code par email, puis le code + le
 * nouveau mot de passe. Pas de lien : l'app mobile n'a pas besoin de liens profonds.
 */
@Injectable()
export class PasswordResetService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(PasswordReset.name) private readonly resets: Model<PasswordReset>,
    @InjectModel(RefreshToken.name) private readonly refreshTokens: Model<RefreshToken>,
    private readonly mailer: Mailer,
  ) {}

  /** Toujours silencieux : ne dit jamais si un compte existe pour cet email. */
  async request(email: string): Promise<void> {
    const user = await this.users.findOne({ email }).exec();
    if (!user) return;
    const code = newResetCode();
    await this.resets
      .updateOne(
        { userId: user._id },
        {
          $set: {
            codeHash: codeHash(user._id, code),
            attempts: 0,
            expiresAt: new Date(Date.now() + LIMITS.resetCodeMinutes * 60_000),
          },
        },
        { upsert: true },
      )
      .exec();
    const hello = user.name ? `Bonjour ${user.name},` : 'Bonjour,';
    const text = [
      hello,
      '',
      `Voici ton code pour choisir un nouveau mot de passe Telos : ${code}`,
      `Il est valable ${LIMITS.resetCodeMinutes} minutes.`,
      '',
      'Si tu n’as rien demandé, ignore cet email : ton mot de passe ne change pas.',
    ].join('\n');
    const html = `<p>${hello}</p><p>Voici ton code pour choisir un nouveau mot de passe Telos :</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>Il est valable ${LIMITS.resetCodeMinutes} minutes.</p><p style="color:#56625a">Si tu n’as rien demandé, ignore cet email : ton mot de passe ne change pas.</p>`;
    await this.mailer.send({ to: user.email, subject: `Ton code Telos : ${code}`, text, html });
  }

  /**
   * Vérifie le code (5 essais), change le mot de passe et ferme toutes les
   * sessions ouvertes. Renvoie l'id du compte pour ouvrir une nouvelle session.
   */
  async reset(email: string, code: string, password: string): Promise<Types.ObjectId> {
    const user = await this.users.findOne({ email }).exec();
    const pending = user ? await this.resets.findOne({ userId: user._id }).exec() : null;
    if (!user || !pending || pending.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException(INVALID_CODE);
    }
    if (!secretMatches(`${user._id.toString()}:${code}`, pending.codeHash)) {
      // Incrément atomique : des essais en parallèle ne contournent pas la limite.
      const after = await this.resets
        .findOneAndUpdate({ _id: pending._id }, { $inc: { attempts: 1 } }, { new: true })
        .exec();
      if (after && after.attempts >= LIMITS.resetCodeAttempts) await after.deleteOne();
      throw new BadRequestException(INVALID_CODE);
    }
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await this.users.updateOne({ _id: user._id }, { $set: { passwordHash } }).exec();
    await pending.deleteOne();
    await this.refreshTokens.deleteMany({ userId: user._id }).exec();
    return user._id;
  }
}
