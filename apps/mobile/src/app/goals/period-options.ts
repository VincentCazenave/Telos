import { type Horizon, nextPeriodKey, shiftPeriodKey } from '@telos/shared';

/** Combien de mois et d'années à venir on propose dans le sélecteur de période. */
export const MONTHS_AHEAD = 12;
export const YEARS_AHEAD = 5;

/** Clé de la période en cours pour un horizon, à partir de la clé du jour. */
export function currentPeriodKey(horizon: Horizon, todayKey: string): string {
  if (horizon === 'day') return todayKey;
  return horizon === 'month' ? todayKey.slice(0, 7) : todayKey.slice(0, 4);
}

/**
 * Vrai si la période est déjà passée. Les clés d'un même horizon se comparent
 * comme des chaînes ('2026-11' < '2026-12').
 */
export function isPastPeriod(key: string, horizon: Horizon, todayKey: string): boolean {
  return key < currentPeriodKey(horizon, todayKey);
}

/** Période proposée par défaut : jamais dans le passé. */
export function clampToPresent(key: string, horizon: Horizon, todayKey: string): string {
  return isPastPeriod(key, horizon, todayKey) ? currentPeriodKey(horizon, todayKey) : key;
}

/**
 * Mois ou années proposés, de la période en cours aux `MONTHS_AHEAD` / `YEARS_AHEAD`
 * suivantes, en allant au moins jusqu'à `selected` s'il est plus loin.
 */
export function upcomingPeriods(
  horizon: 'month' | 'year',
  todayKey: string,
  selected?: string,
): string[] {
  const count = horizon === 'month' ? MONTHS_AHEAD : YEARS_AHEAD;
  const first = currentPeriodKey(horizon, todayKey);
  const keys: string[] = [];
  for (let key = first; keys.length < count || (selected && key <= selected);) {
    keys.push(key);
    key = nextPeriodKey(key);
  }
  return keys;
}

/** « Aujourd'hui », « Demain » ou une autre date, pour le choix rapide du jour. */
export type DayChoice = 'today' | 'tomorrow' | 'other';

export function dayChoiceOf(key: string, todayKey: string): DayChoice {
  if (key === todayKey) return 'today';
  return key === shiftPeriodKey(todayKey, 1) ? 'tomorrow' : 'other';
}
