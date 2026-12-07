import { computeCorrelations, type DayGoalStats } from './correlations';
import { type Horizon, type Mood, MOODS } from './enums';
import { daysBetween, nextPeriodKey, progressOf } from './period';
import type { Goal, PeriodKey, Progress, YearData } from './types';

/** Le wrap d'une année se débloque le 1er décembre. */
export const WRAP_OPENS = '12-01';

/** Le wrap de `year` est-il disponible ? (dès le 1er décembre, et pour les années passées) */
export function wrapAvailable(year: string, todayKey: string): boolean {
  return todayKey >= `${year}-${WRAP_OPENS}`;
}

export interface WrapTopGoal {
  title: string;
  done: boolean;
  /** Étapes cochées : objectifs du mois et du jour rattachés. */
  steps: number;
}

export interface Wrap {
  year: string;
  /** Soirées notées dans l'année. */
  daysNoted: number;
  /** Plus longue série de soirées notées d'affilée. */
  longestStreak: number;
  averageMood: number | null;
  /** Jours par humeur, de 1 à 5. */
  distribution: Record<Mood, number>;
  /** Humeur la plus fréquente (la plus haute en cas d'égalité). */
  topMood: Mood | null;
  /** Mois ('YYYY-MM') à la meilleure humeur moyenne, avec 5 soirées notées au moins. */
  bestMonth: PeriodKey | null;
  goals: Record<Horizon, Progress>;
  /** Objectif annuel qui a le plus avancé. */
  topGoal: WrapTopGoal | null;
  /** Mois ('YYYY-MM') avec le plus d'objectifs du jour cochés. */
  busiestMonth: PeriodKey | null;
  busiestMonthDone: number;
  /** Meilleur jour de la semaine (0 = lundi), si assez de données. */
  bestWeekday: number | null;
  reviewsWritten: number;
  /** Une ligne « + » d'un bilan, à mettre en avant. */
  highlight: string | null;
}

const round1 = (n: number): number => Math.round(n * 10) / 10;
const BEST_MONTH_MIN_DAYS = 5;

function longestStreak(dates: readonly string[]): number {
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of [...dates].sort()) {
    run = prev && nextPeriodKey(prev) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

function dailyStats(goals: readonly Goal[]): DayGoalStats[] {
  const map = new Map<string, DayGoalStats>();
  for (const g of goals) {
    if (g.horizon !== 'day') continue;
    const s = map.get(g.periodKey) ?? { date: g.periodKey, total: 0, done: 0 };
    s.total += 1;
    if (g.done) s.done += 1;
    map.set(g.periodKey, s);
  }
  return [...map.values()];
}

function topGoal(goals: readonly Goal[]): WrapTopGoal | null {
  const years = goals.filter((g) => g.horizon === 'year');
  if (years.length === 0) return null;
  const parentOf = new Map(goals.map((g) => [g.id, g.parentId]));
  const steps = new Map<string, number>(years.map((g) => [g.id, 0]));
  for (const g of goals) {
    if (g.horizon === 'year' || !g.done) continue;
    // Remonte jusqu'à l'objectif annuel (jour → mois → année).
    let parent = g.parentId;
    let guard = 0;
    while (parent && !steps.has(parent) && guard < 3) {
      parent = parentOf.get(parent);
      guard += 1;
    }
    if (parent && steps.has(parent)) steps.set(parent, (steps.get(parent) ?? 0) + 1);
  }
  const ranked = [...years].sort(
    (a, b) => (steps.get(b.id) ?? 0) - (steps.get(a.id) ?? 0) || Number(b.done) - Number(a.done),
  );
  const top = ranked[0];
  if (!top) return null;
  return { title: top.title, done: top.done, steps: steps.get(top.id) ?? 0 };
}

/** Calcule le wrap d'une année à partir des données brutes de GET /wrap/:year. */
export function computeWrap(data: YearData): Wrap {
  const { days, goals, reviews } = data;
  const distribution = Object.fromEntries(MOODS.map((m) => [m, 0])) as Record<Mood, number>;
  for (const d of days) distribution[d.mood] += 1;
  const topMood = days.length
    ? ([...MOODS].reverse().reduce((a, b) => (distribution[b] > distribution[a] ? b : a)) as Mood)
    : null;

  const byMonth = new Map<string, number[]>();
  for (const d of days) {
    const m = d.date.slice(0, 7);
    byMonth.set(m, [...(byMonth.get(m) ?? []), d.mood]);
  }
  let bestMonth: string | null = null;
  let bestAvg = -1;
  for (const [m, moods] of byMonth) {
    if (moods.length < BEST_MONTH_MIN_DAYS) continue;
    const avg = moods.reduce((s, x) => s + x, 0) / moods.length;
    if (avg > bestAvg) {
      bestAvg = avg;
      bestMonth = m;
    }
  }

  const doneByMonth = new Map<string, number>();
  for (const g of goals) {
    if (g.horizon !== 'day' || !g.done) continue;
    const m = g.periodKey.slice(0, 7);
    doneByMonth.set(m, (doneByMonth.get(m) ?? 0) + 1);
  }
  let busiestMonth: string | null = null;
  let busiestMonthDone = 0;
  for (const [m, n] of doneByMonth) {
    if (n > busiestMonthDone) {
      busiestMonth = m;
      busiestMonthDone = n;
    }
  }

  const weekdays = computeCorrelations(days, dailyStats(goals)).weekdays;
  let bestWeekday: number | null = null;
  weekdays.forEach((v, i) => {
    if (v !== null && (bestWeekday === null || v > (weekdays[bestWeekday] ?? 0))) bestWeekday = i;
  });

  const bestReview = reviews.find((r) => r.month === bestMonth && r.plus.length > 0);
  const anyReview = reviews.find((r) => r.plus.length > 0);
  const highlight = (bestReview ?? anyReview)?.plus[0] ?? null;

  const of = (h: Horizon): Progress => progressOf(goals.filter((g) => g.horizon === h));

  return {
    year: data.year,
    daysNoted: days.length,
    longestStreak: longestStreak(days.map((d) => d.date)),
    averageMood: days.length ? round1(days.reduce((s, d) => s + d.mood, 0) / days.length) : null,
    distribution,
    topMood,
    bestMonth,
    goals: { year: of('year'), month: of('month'), day: of('day') },
    topGoal: topGoal(goals),
    busiestMonth,
    busiestMonthDone,
    bestWeekday,
    reviewsWritten: reviews.length,
    highlight,
  };
}

/** Nombre de jours de l'année (365 ou 366). */
export function daysInYear(year: string): number {
  return daysBetween(`${year}-01-01`, `${year}-12-31`) + 1;
}
