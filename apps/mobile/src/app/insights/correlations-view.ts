import type { Correlations, MoodComparison } from '@telos/shared';

/** Nombre décimal à la française : 3.5 → « 3,5 ». */
export function decimal(n: number): string {
  return n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Écart jugé significatif entre deux humeurs moyennes. */
export const MEANINGFUL_DELTA = 0.3;

export type Verdict = 'better' | 'worse' | 'same';

export function verdictOf(c: MoodComparison): Verdict {
  if (c.delta >= MEANINGFUL_DELTA) return 'better';
  if (c.delta <= -MEANINGFUL_DELTA) return 'worse';
  return 'same';
}

export type Strength = 'strong' | 'moderate' | 'weak' | 'none';

/** Force d'un coefficient de Pearson, en valeur absolue. */
export function strengthOf(r: number): Strength {
  const a = Math.abs(r);
  if (a >= 0.5) return 'strong';
  if (a >= 0.3) return 'moderate';
  if (a >= 0.1) return 'weak';
  return 'none';
}

/** Meilleur et pire jour de la semaine (indices 0 = lundi), s'ils diffèrent. */
export function bestAndWorstDay(c: Correlations): { best: number; worst: number } | null {
  let best = -1;
  let worst = -1;
  c.weekdays.forEach((v, i) => {
    if (v === null) return;
    if (best < 0 || v > (c.weekdays[best] ?? 0)) best = i;
    if (worst < 0 || v < (c.weekdays[worst] ?? 6)) worst = i;
  });
  if (best < 0 || best === worst) return null;
  return { best, worst };
}

/** Aperçu flouté montré tant que les corrélations sont verrouillées (données fictives). */
export const SAMPLE: Correlations = {
  days: 60,
  averageMood: 3.6,
  allDone: { with: 4.2, without: 3.1, withDays: 24, withoutDays: 30, delta: 1.1 },
  withGoals: { with: 3.8, without: 3.2, withDays: 54, withoutDays: 6, delta: 0.6 },
  nextDay: { with: 3.9, without: 3.4, withDays: 24, withoutDays: 30, delta: 0.5 },
  overload: { with: 2.9, without: 3.8, withDays: 8, withoutDays: 46, delta: -0.9 },
  weekdays: [3.1, 3.4, 3.5, 3.6, 3.9, 4.3, 4.0],
  coefficient: 0.46,
};
