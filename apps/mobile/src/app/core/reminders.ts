import { inject, Injectable } from '@angular/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { dayKeysIn, periodKeyFor, shiftPeriodKey, type User } from '@telos/shared';
import { COMPANION_INFO } from '../companions/companions';
import { Clock } from './clock';

/** Identifiants des notifications gérées par Telos. */
export const REMINDER_IDS = {
  /** Un rappel « objectifs du jour » par jour à venir : 200 à 229 (voir buildReminders). */
  dayFirst: 200,
  dayCount: 30,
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

/** Objectifs essentiels pas encore cochés, par jour ('YYYY-MM-DD' → titres). */
export type EssentialsByDay = Readonly<Record<string, readonly string[]>>;

/** Phrase du compagnon qui cite l'essentiel du jour (« et N autres » s'il y en a plusieurs). */
export function essentialBody(template: string, titles: readonly string[]): string {
  const [first = '', ...rest] = titles;
  const goal =
    rest.length > 0
      ? `« ${first} » (et ${rest.length} autre${rest.length > 1 ? 's' : ''})`
      : `« ${first} »`;
  return template.replace('{goal}', goal);
}

/**
 * Calcule les notifications locales d'un utilisateur, écrites par son compagnon :
 * objectifs du jour (les 30 prochains jours, pour citer l'essentiel du jour),
 * soirée (chaque jour), bilan le dernier jour de chaque mois.
 */
export function buildReminders(
  user: User,
  now: Date,
  essentials: EssentialsByDay = {},
): LocalNotificationSchema[] {
  const companion = COMPANION_INFO[user.companion].texts;
  const texts = companion.notifications;
  const list: LocalNotificationSchema[] = [];
  const { dayAt, eveningAt, monthEnabled } = user.reminders;

  if (dayAt) {
    // Un rappel par date plutôt qu'un rappel répété : le texte peut changer d'un jour à l'autre.
    const { hour, minute } = hm(dayAt);
    const today = periodKeyFor('day', now, user.timezone);
    for (let i = 0; i < REMINDER_IDS.dayCount; i += 1) {
      const day = shiftPeriodKey(today, i);
      const [y = 1970, m = 1, d = 1] = day.split('-').map(Number);
      const at = new Date(y, m - 1, d, hour, minute);
      if (at.getTime() <= now.getTime()) continue;
      const titles = essentials[day] ?? [];
      list.push({
        id: REMINDER_IDS.dayFirst + i,
        title: texts.day.title,
        body:
          titles.length > 0 ? essentialBody(companion.essentialReminder, titles) : texts.day.body,
        schedule: { at, allowWhileIdle: true },
        extra: { route: '/tabs/aujourdhui' },
      });
    }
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
  // Ancien rappel quotidien répété (avant les essentiels) : annulé lui aussi.
  1,
  ...Array.from({ length: REMINDER_IDS.dayCount }, (_, i) => REMINDER_IDS.dayFirst + i),
  REMINDER_IDS.evening,
  ...Array.from({ length: REMINDER_IDS.monthCount }, (_, i) => REMINDER_IDS.monthFirst + i),
];

/** Programme les rappels sur le téléphone (notifications locales, sans serveur). */
@Injectable({ providedIn: 'root' })
export class Reminders {
  private readonly clock = inject(Clock);
  private essentials: EssentialsByDay = {};

  /**
   * Remplace les rappels programmés par ceux du profil. Sans autorisation, ne fait rien.
   * `essentials` : les essentiels non cochés connus de l'app (écran Aujourd'hui).
   */
  async sync(user: User, essentials?: EssentialsByDay): Promise<number> {
    if (essentials) this.essentials = essentials;
    try {
      await this.cancelAll();
      const { display } = await LocalNotifications.checkPermissions();
      if (display !== 'granted') return 0;
      const notifications = buildReminders(user, this.clock.now(), this.essentials);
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
