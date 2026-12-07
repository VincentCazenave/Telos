import type { Mood } from './enums';
import { LIMITS } from './limits';
import { daysBetween, nextPeriodKey } from './period';
import type { PeriodKey } from './types';

export interface CorrelationsAvailability {
  unlocked: boolean;
  /** Jours restants avant le déblocage (0 une fois débloqué). */
  daysRemaining: number;
}

/**
 * Les corrélations humeur / objectifs restent floutées tant qu'il n'y a pas
 * `LIMITS.correlationMinDays` jours depuis la première humeur saisie.
 *
 * @param firstEntryDay clé de jour de la première humeur, ou null si aucune
 * @param today clé de jour d'aujourd'hui, dans le fuseau de l'utilisateur
 */
export function correlationsAvailability(
  firstEntryDay: string | null,
  today: string,
): CorrelationsAvailability {
  if (!firstEntryDay) return { unlocked: false, daysRemaining: LIMITS.correlationMinDays };
  const elapsed = daysBetween(firstEntryDay, today);
  const daysRemaining = Math.max(0, LIMITS.correlationMinDays - elapsed);
  return { unlocked: daysRemaining === 0, daysRemaining };
}

/** Objectifs du jour d'une date : renvoyé par GET /goals/daily. */
export interface DayGoalStats {
  date: PeriodKey;
  total: number;
  done: number;
}

/** Humeur moyenne de deux groupes de jours. */
export interface MoodComparison {
  /** Humeur moyenne (1 à 5, une décimale) des jours du groupe « avec ». */
  with: number;
  /** Humeur moyenne des jours du groupe « sans ». */
  without: number;
  withDays: number;
  withoutDays: number;
  /** with − without, une décimale. Positif : le groupe « avec » va mieux. */
  delta: number;
}

export interface Correlations {
  /** Jours avec une humeur notée. */
  days: number;
  averageMood: number | null;
  /** Jours où tous les objectifs sont cochés, contre jours où il en reste. */
  allDone: MoodComparison | null;
  /** Jours avec au moins un objectif, contre jours sans objectif. */
  withGoals: MoodComparison | null;
  /** Lendemain d'une journée où tout est coché, contre les autres lendemains. */
  nextDay: MoodComparison | null;
  /** Jours chargés (plus de 5 objectifs), contre jours à 5 objectifs ou moins. */
  overload: MoodComparison | null;
  /** Humeur moyenne par jour de la semaine, du lundi au dimanche (null si trop peu de jours). */
  weekdays: (number | null)[];
  /** Coefficient de Pearson entre le taux d'objectifs cochés et l'humeur, de −1 à 1. */
  coefficient: number | null;
}

/** Jours minimum dans chaque groupe pour qu'une comparaison soit montrée. */
export const CORRELATION_MIN_GROUP = 5;
/** Jours minimum d'un jour de la semaine pour afficher sa moyenne. */
export const CORRELATION_MIN_WEEKDAY = 3;

const round1 = (n: number): number => Math.round(n * 10) / 10;
const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;

function compare(withMoods: number[], withoutMoods: number[]): MoodComparison | null {
  if (withMoods.length < CORRELATION_MIN_GROUP || withoutMoods.length < CORRELATION_MIN_GROUP) {
    return null;
  }
  const w = mean(withMoods);
  const wo = mean(withoutMoods);
  return {
    with: round1(w),
    without: round1(wo),
    withDays: withMoods.length,
    withoutDays: withoutMoods.length,
    delta: round1(w - wo),
  };
}

function pearson(xs: readonly number[], ys: readonly number[]): number | null {
  if (xs.length < CORRELATION_MIN_GROUP * 2) return null;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx = 0;
  let dy = 0;
  xs.forEach((x, i) => {
    const y = ys[i] ?? my;
    num += (x - mx) * (y - my);
    dx += (x - mx) ** 2;
    dy += (y - my) ** 2;
  });
  if (dx === 0 || dy === 0) return null;
  return Math.round((num / Math.sqrt(dx * dy)) * 100) / 100;
}

/** 0 = lundi … 6 = dimanche. */
export function weekdayOf(dayKey: string): number {
  const [y = 1970, m = 1, d = 1] = dayKey.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/**
 * Croise les humeurs du soir et les objectifs du jour. Calcul pur, fait sur le
 * téléphone : le serveur ne renvoie que les données brutes.
 */
export function computeCorrelations(
  entries: ReadonlyArray<{ date: PeriodKey; mood: Mood }>,
  goals: readonly DayGoalStats[],
): Correlations {
  const byDate = new Map(goals.map((g) => [g.date, g]));
  const moodByDate = new Map(entries.map((e) => [e.date, e.mood]));

  const allDone: [number[], number[]] = [[], []];
  const withGoals: [number[], number[]] = [[], []];
  const nextDay: [number[], number[]] = [[], []];
  const overload: [number[], number[]] = [[], []];
  const weekdays: number[][] = Array.from({ length: 7 }, () => []);
  const rates: number[] = [];
  const rateMoods: number[] = [];

  for (const { date, mood } of entries) {
    const g = byDate.get(date);
    const hasGoals = !!g && g.total > 0;
    withGoals[hasGoals ? 0 : 1].push(mood);
    weekdays[weekdayOf(date)]?.push(mood);
    if (g && hasGoals) {
      allDone[g.done === g.total ? 0 : 1].push(mood);
      overload[g.total > LIMITS.dailyGoalsWarningThreshold ? 0 : 1].push(mood);
      rates.push(g.done / g.total);
      rateMoods.push(mood);
      const next = moodByDate.get(nextPeriodKey(date));
      if (next !== undefined) nextDay[g.done === g.total ? 0 : 1].push(next);
    }
  }

  return {
    days: entries.length,
    averageMood: entries.length ? round1(mean(entries.map((e) => e.mood))) : null,
    allDone: compare(...allDone),
    withGoals: compare(...withGoals),
    nextDay: compare(...nextDay),
    overload: compare(...overload),
    weekdays: weekdays.map((ms) =>
      ms.length >= CORRELATION_MIN_WEEKDAY ? round1(mean(ms)) : null,
    ),
    coefficient: pearson(rates, rateMoods),
  };
}
