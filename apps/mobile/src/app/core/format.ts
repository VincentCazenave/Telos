import type { Horizon } from '@telos/shared';

/** Date UTC à midi pour une clé de période : évite tout décalage de fuseau à l'affichage. */
function dateOf(key: string): Date {
  const [y = 1970, m = 1, d = 1] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const DAY = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const MONTH_SHORT = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' });

/** « Lundi 7 décembre », « Décembre 2026 », « 2026 ». */
export function formatPeriod(key: string, horizon: Horizon): string {
  if (horizon === 'year') return key;
  return capitalize((horizon === 'month' ? MONTH : DAY).format(dateOf(key)));
}

/** « décembre ». */
export function monthName(key: string): string {
  return MONTH_SHORT.format(dateOf(key));
}
