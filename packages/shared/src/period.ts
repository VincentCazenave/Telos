import { type Horizon, PARENT_HORIZON } from './enums';
import type { PeriodKey, Progress } from './types';

const PATTERNS: Record<Horizon, RegExp> = {
  year: /^(\d{4})$/,
  month: /^(\d{4})-(\d{2})$/,
  day: /^(\d{4})-(\d{2})-(\d{2})$/,
};

const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

/**
 * Date calendaire (année, mois, jour) de `date` dans le fuseau `timeZone`.
 * Sans fuseau, utilise celui de l'appareil. Les clés de période sont toujours
 * calculées côté client, dans le fuseau de l'utilisateur.
 */
export function calendarDate(date: Date, timeZone?: string): CalendarDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string): number => Number(parts.find((p) => p.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** Clé de période ('YYYY', 'YYYY-MM' ou 'YYYY-MM-DD') de `date` pour l'horizon donné. */
export function periodKeyFor(horizon: Horizon, date: Date, timeZone?: string): PeriodKey {
  const { year, month, day } = calendarDate(date, timeZone);
  switch (horizon) {
    case 'year':
      return pad(year, 4);
    case 'month':
      return `${pad(year, 4)}-${pad(month)}`;
    case 'day':
      return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
  }
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Horizon d'une clé de période, ou null si la clé n'est pas valide. */
export function horizonOfKey(key: string): Horizon | null {
  for (const horizon of ['day', 'month', 'year'] as const) {
    if (isValidPeriodKey(horizon, key)) return horizon;
  }
  return null;
}

/** Vérifie le format et la validité calendaire (pas de 2026-02-30). */
export function isValidPeriodKey(horizon: Horizon, key: string): boolean {
  const match = PATTERNS[horizon].exec(key);
  if (!match) return false;
  const year = Number(match[1]);
  if (year < 1970 || year > 9999) return false;
  if (horizon === 'year') return true;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return false;
  if (horizon === 'month') return true;
  const day = Number(match[3]);
  return day >= 1 && day <= daysInMonth(year, month);
}

function parse(key: string): { horizon: Horizon; year: number; month: number; day: number } {
  const horizon = horizonOfKey(key);
  if (!horizon) throw new RangeError(`Clé de période invalide : « ${key} »`);
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  return { horizon, year, month, day };
}

/** Clé de la période parente : jour → mois → année. Null pour une année. */
export function parentPeriodKey(key: string): PeriodKey | null {
  const { horizon } = parse(key);
  const parent = PARENT_HORIZON[horizon];
  if (!parent) return null;
  return parent === 'month' ? key.slice(0, 7) : key.slice(0, 4);
}

/** Décale une clé de `offset` périodes de son propre horizon (négatif = passé). */
export function shiftPeriodKey(key: string, offset: number): PeriodKey {
  const { horizon, year, month, day } = parse(key);
  if (horizon === 'year') return pad(year + offset, 4);
  if (horizon === 'month') {
    const d = new Date(Date.UTC(year, month - 1 + offset, 1));
    return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}`;
  }
  const d = new Date(Date.UTC(year, month - 1, day + offset));
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export const nextPeriodKey = (key: string): PeriodKey => shiftPeriodKey(key, 1);
export const previousPeriodKey = (key: string): PeriodKey => shiftPeriodKey(key, -1);

/** Toutes les clés de jour d'un mois ('YYYY-MM') ou d'une année ('YYYY'), dans l'ordre. */
export function dayKeysIn(key: string): PeriodKey[] {
  const { horizon, year, month } = parse(key);
  if (horizon === 'day') return [key];
  const months = horizon === 'month' ? [month] : Array.from({ length: 12 }, (_, i) => i + 1);
  return months.flatMap((m) =>
    Array.from(
      { length: daysInMonth(year, m) },
      (_, i) => `${pad(year, 4)}-${pad(m)}-${pad(i + 1)}`,
    ),
  );
}

/** Nombre de jours entre deux clés de jour (b − a). */
export function daysBetween(a: string, b: string): number {
  const pa = parse(a);
  const pb = parse(b);
  if (pa.horizon !== 'day' || pb.horizon !== 'day') {
    throw new RangeError('daysBetween attend deux clés de jour');
  }
  const ms = Date.UTC(pb.year, pb.month - 1, pb.day) - Date.UTC(pa.year, pa.month - 1, pa.day);
  return Math.round(ms / 86_400_000);
}

/** Progression d'une liste d'objectifs, en pourcentage entier. */
export function progressOf(goals: ReadonlyArray<{ done: boolean }>): Progress {
  const total = goals.length;
  const done = goals.filter((g) => g.done).length;
  return { total, done, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}
