import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, Types } from 'mongoose';

/** Demande de nouveau mot de passe : un seul code actif par compte, empreinte seulement. */
@Schema({ timestamps: true, collection: 'password_resets' })
export class PasswordReset {
  @Prop({ type: SchemaTypes.ObjectId, required: true, unique: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  codeHash: string;

  @Prop({ default: 0 })
  attempts: number;

  /** MongoDB supprime le document à cette date (index TTL). */
  @Prop({ required: true, expires: 0 })
  expiresAt: Date;
}

export type PasswordResetDocument = HydratedDocument<PasswordReset>;
export const PasswordResetSchema = SchemaFactory.createForClass(PasswordReset);
