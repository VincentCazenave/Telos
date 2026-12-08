import type { User as PublicUser } from '@telos/shared';
import type { UserDocument } from './user.schema.js';

/** Version publique d'un utilisateur : jamais de hash de mot de passe. */
export function toPublicUser(doc: UserDocument): PublicUser {
  return {
    id: doc._id.toString(),
    email: doc.email,
    ...(doc.name ? { name: doc.name } : {}),
    companion: doc.companion,
    theme: doc.theme,
    reminders: {
      dayAt: doc.reminders.dayAt,
      eveningAt: doc.reminders.eveningAt,
      monthEnabled: doc.reminders.monthEnabled,
    },
    timezone: doc.timezone,
    plan: doc.plan ?? 'free',
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
