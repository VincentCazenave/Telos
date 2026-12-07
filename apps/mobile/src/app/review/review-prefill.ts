import { type DayEntry, type Goal, LIMITS } from '@telos/shared';

export interface PrefillInput {
  goals: readonly Pick<Goal, 'title' | 'done'>[];
  entries: readonly Pick<DayEntry, 'mood'>[];
  /** Vrai à partir des 3 derniers jours du mois (ou pour un mois passé). */
  monthEnding: boolean;
}

const days = (n: number): string => `${n} journée${n > 1 ? 's' : ''}`;

/**
 * Bilan prérempli à partir du mois : objectifs faits et belles journées dans le +,
 * journées difficiles dans le −. Les objectifs pas terminés ne vont dans le −
 * qu'en fin de mois : avant, ils sont encore en cours. L'utilisateur réécrit ensuite.
 */
export function prefillReview({ goals, entries, monthEnding }: PrefillInput): {
  plus: string[];
  minus: string[];
} {
  const cut = (list: string[]): string[] => list.slice(0, LIMITS.reviewItemsMax);
  const good = entries.filter((e) => e.mood >= 4).length;
  const hard = entries.filter((e) => e.mood <= 2).length;
  const plus = goals.filter((g) => g.done).map((g) => g.title);
  if (good > 0) plus.push(`${days(good)} « Bien » ou « Super »`);
  const minus = monthEnding
    ? goals.filter((g) => !g.done).map((g) => `${g.title} (pas terminé)`)
    : [];
  if (hard > 0) minus.push(`${days(hard)} « Très dur » ou « Bof »`);
  return { plus: cut(plus), minus: cut(minus) };
}

/** Lignes à envoyer : sans espaces superflus, sans lignes vides. */
export function cleanLines(lines: readonly string[]): string[] {
  return lines
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.slice(0, LIMITS.reviewItemMax))
    .slice(0, LIMITS.reviewItemsMax);
}
