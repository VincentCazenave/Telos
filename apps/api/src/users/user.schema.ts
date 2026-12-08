import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  COMPANIONS,
  type CompanionId,
  DEFAULT_REMINDERS,
  type NotificationKind,
  PLANS,
  type Plan,
  type ReminderSettings,
  THEME_PREFERENCES,
  type ThemePreference,
} from '@telos/shared';
import type { HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class Reminders implements ReminderSettings {
  @Prop({ type: String, default: DEFAULT_REMINDERS.dayAt })
  dayAt: string | null;

  @Prop({ type: String, default: DEFAULT_REMINDERS.eveningAt })
  eveningAt: string | null;

  @Prop({ type: Boolean, default: DEFAULT_REMINDERS.monthEnabled })
  monthEnabled: boolean;
}
const RemindersSchema = SchemaFactory.createForClass(Reminders);

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  /** Absent pour un compte créé avec Google ou Apple. */
  @Prop({ select: false })
  passwordHash?: string;

  /** Identifiant Google (claim `sub`), si le compte est lié à Google. */
  @Prop({ select: false })
  googleId?: string;

  /** Identifiant Apple (claim `sub`), si le compte est lié à Apple. */
  @Prop({ select: false })
  appleId?: string;

  @Prop({ trim: true })
  name?: string;

  @Prop({ type: String, enum: COMPANIONS, default: 'grain' })
  companion: CompanionId;

  @Prop({ type: String, enum: THEME_PREFERENCES, default: 'system' })
  theme: ThemePreference;

  @Prop({ type: RemindersSchema, default: () => ({ ...DEFAULT_REMINDERS }) })
  reminders: Reminders;

  @Prop({ default: 'Europe/Paris' })
  timezone: string;

  /** Offre. Jamais modifiable par PATCH /me : posée à la main tant qu'il n'y a pas d'achat intégré. */
  @Prop({ type: String, enum: PLANS, default: 'free' })
  plan: Plan;

  /** Push : dernière période traitée par type de notification (anti-doublon). */
  @Prop({ type: Object, default: () => ({}), select: false })
  lastPush: Partial<Record<NotificationKind, string>>;

  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ googleId: 1 }, { unique: true, sparse: true });
UserSchema.index({ appleId: 1 }, { unique: true, sparse: true });
