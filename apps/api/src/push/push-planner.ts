import {
  type CompanionId,
  dayKeysIn,
  LIMITS,
  type NotificationKind,
  periodKeyFor,
  type ReminderSettings,
} from '@telos/shared';

/** Une notification à envisager : sa fenêtre est ouverte et elle n'a pas encore été traitée. */
export interface PushCandidate {
  kind: NotificationKind;
  /** Jour, mois ou année concerné, en heure locale de l'utilisateur. */
  periodKey: string;
}

export interface PlannerUser {
  timezone: string;
  companion: CompanionId;
  reminders: ReminderSettings;
  /** Dernière période traitée pour chaque type (envoyée ou jugée inutile). */
  lastPush?: Partial<Record<NotificationKind, string>>;
}

/** Durée pendant laquelle une notification peut partir après son heure (tâche toutes les 15 min). */
export const PUSH_WINDOW_MINUTES = 60;
export const MONTH_REMINDER_AT = '20:00';
export const WRAP_AT = '11:00';
export const CORRELATIONS_AT = '12:00';
/** Le wrap est annoncé le 1er décembre. */
export const WRAP_DAY = '12-01';

function minutesOf(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Heure locale (minutes depuis minuit) de `now` dans le fuseau. */
export function localMinutes(now: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string): number => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get('hour') * 60 + get('minute');
}

const inWindow = (now: number, at: string): boolean => {
  const start = minutesOf(at);
  return now >= start && now < start + PUSH_WINDOW_MINUTES;
};

/**
 * Exception à la règle « le serveur ne calcule pas aujourd'hui » : pour le push,
 * le serveur calcule l'heure locale avec le fuseau enregistré dans le profil.
 */
export function pushCandidates(user: PlannerUser, now: Date): PushCandidate[] {
  const tz = user.timezone;
  const minutes = localMinutes(now, tz);
  const day = periodKeyFor('day', now, tz);
  const month = day.slice(0, 7);
  const year = day.slice(0, 4);
  const last = user.lastPush ?? {};
  const out: PushCandidate[] = [];
  const add = (kind: NotificationKind, periodKey: string, at: string | null): void => {
    if (at && inWindow(minutes, at) && last[kind] !== periodKey) out.push({ kind, periodKey });
  };

  add('day', day, user.reminders.dayAt);
  add('evening', day, user.reminders.eveningAt);
  const lastDay = dayKeysIn(month).at(-1);
  if (user.reminders.monthEnabled && day === lastDay) add('month', month, MONTH_REMINDER_AT);
  if (day.slice(5) === WRAP_DAY) add('wrap', year, WRAP_AT);
  // Les corrélations ne s'annoncent qu'une fois dans la vie du compte.
  if (!last.correlations) add('correlations', day, CORRELATIONS_AT);
  return out;
}

/** Jours d'humeur nécessaires avant d'annoncer les corrélations. */
export const CORRELATIONS_DAYS = LIMITS.correlationMinDays;
