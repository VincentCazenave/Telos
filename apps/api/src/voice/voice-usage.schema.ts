import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

/** Nombre de récits vocaux d'un utilisateur pour un jour (son fuseau). Purgé après 3 jours. */
@Schema({ timestamps: true, collection: 'voice_usage' })
export class VoiceUsage {
  @Prop({ type: Types.ObjectId, required: true })
  userId: Types.ObjectId;

  /** 'YYYY-MM-DD' dans le fuseau de l'utilisateur. */
  @Prop({ required: true })
  date: string;

  @Prop({ default: 0 })
  count: number;

  createdAt: Date;
}

export const VoiceUsageSchema = SchemaFactory.createForClass(VoiceUsage);
VoiceUsageSchema.index({ userId: 1, date: 1 }, { unique: true });
VoiceUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 3 * 24 * 3600 });
