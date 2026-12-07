import { type DayEntry, type Mood, MOODS } from '@telos/shared';

/** Nombre de jours par humeur. */
export function moodDistribution(entries: readonly Pick<DayEntry, 'mood'>[]): Record<Mood, number> {
  const counts = Object.fromEntries(MOODS.map((m) => [m, 0])) as Record<Mood, number>;
  for (const e of entries) counts[e.mood] += 1;
  return counts;
}

/** Humeur moyenne arrondie, ou null sans saisie. */
export function averageMood(entries: readonly Pick<DayEntry, 'mood'>[]): Mood | null {
  if (entries.length === 0) return null;
  const avg = entries.reduce((sum, e) => sum + e.mood, 0) / entries.length;
  return Math.min(5, Math.max(1, Math.round(avg))) as Mood;
}

/** Cases d'un mois pour un calendrier qui commence le lundi (null = case vide). */
export function calendarCells(monthKey: string): (string | null)[] {
  const [y = 1970, m = 1] = monthKey.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0 = dimanche
  const offset = (first + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= days; d += 1) cells.push(`${monthKey}-${String(d).padStart(2, '0')}`);
  return cells;
}
