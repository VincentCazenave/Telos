import { inject, Injectable } from '@angular/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { dayKeysIn, periodKeyFor, shiftPeriodKey, type User } from '@telos/shared';
import { COMPANION_INFO } from '../companions/companions';
import { Clock } from './clock';

/** Identifiants des notifications gérées par Telos. */
export const REMINDER_IDS = {
  day: 1,
  evening: 2,
  /** Un rappel de bilan par mois à venir : 100 à 111. */
  monthFirst: 100,
  monthCount: 12,
} as const;

const MONTH_REMINDER_TIME = '20:00';

function hm(time: string): { hour: number; minute: number } {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return { hour, minute };
}

/**
 * Calcule les notifications locales d'un utilisateur, écrites par son compagnon :
 * objectifs du jour et soirée (chaque jour), bilan le dernier jour de chaque mois.
 */
export function buildReminders(user: User, now: Date): LocalNotificationSchema[] {
  const texts = COMPANION_INFO[user.companion].texts.notifications;
  const list: LocalNotificationSchema[] = [];
  const { dayAt, eveningAt, monthEnabled } = user.reminders;

  if (dayAt) {
    list.push({
      id: REMINDER_IDS.day,
      title: texts.day.title,
      body: texts.day.body,
      schedule: { on: hm(dayAt), allowWhileIdle: true },
      extra: { route: '/tabs/aujourdhui' },
    });
  }
  if (eveningAt) {
    list.push({
      id: REMINDER_IDS.evening,
      title: texts.evening.title,
      body: texts.evening.body,
      schedule: { on: hm(eveningAt), allowWhileIdle: true },
      extra: { route: '/tabs/aujourdhui', evening: true },
    });
  }
  if (monthEnabled) {
    // « Dernier jour du mois » ne s'exprime pas en répétition : on programme les 12 prochains.
    const { hour, minute } = hm(MONTH_REMINDER_TIME);
    const thisMonth = periodKeyFor('month', now, user.timezone);
    for (let i = 0; i < REMINDER_IDS.monthCount; i += 1) {
      const month = shiftPeriodKey(thisMonth, i);
      const days = dayKeysIn(month);
      const [y = 1970, m = 1, d = 28] = (days[days.length - 1] ?? `${month}-28`)
        .split('-')
        .map(Number);
      // Heure locale du téléphone (les rappels se déclenchent à l'heure du téléphone).
      const at = new Date(y, m - 1, d, hour, minute);
      if (at.getTime() <= now.getTime()) continue;
      list.push({
        id: REMINDER_IDS.monthFirst + i,
        title: texts.month.title,
        body: texts.month.body,
        schedule: { at, allowWhileIdle: true },
        extra: { route: `/tabs/mois/bilan/${month}` },
      });
    }
  }
  return list;
}

const ALL_IDS = [
  REMINDER_IDS.day,
  REMINDER_IDS.evening,
  ...Array.from({ length: REMINDER_IDS.monthCount }, (_, i) => REMINDER_IDS.monthFirst + i),
];

/** Programme les rappels sur le téléphone (notifications locales, sans serveur). */
@Injectable({ providedIn: 'root' })
export class Reminders {
  private readonly clock = inject(Clock);

  /** Remplace les rappels programmés par ceux du profil. Sans autorisation, ne fait rien. */
  async sync(user: User): Promise<number> {
    try {
      await this.cancelAll();
      const { display } = await LocalNotifications.checkPermissions();
      if (display !== 'granted') return 0;
      const notifications = buildReminders(user, this.clock.now());
      if (notifications.length > 0) await LocalNotifications.schedule({ notifications });
      return notifications.length;
    } catch {
      return 0; // navigateur sans notifications : l'app fonctionne sans rappels
    }
  }

  async cancelAll(): Promise<void> {
    try {
      await LocalNotifications.cancel({ notifications: ALL_IDS.map((id) => ({ id })) });
    } catch {
      // rien à annuler
    }
  }
}
