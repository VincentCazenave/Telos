import { type Goal, LIMITS } from '@telos/shared';

/**
 * Bilan prérempli à partir des objectifs du mois : les objectifs faits
 * vont dans le +, les autres dans le −. L'utilisateur réécrit ensuite.
 */
export function prefillReview(goals: readonly Pick<Goal, 'title' | 'done'>[]): {
  plus: string[];
  minus: string[];
} {
  const cut = (list: string[]): string[] => list.slice(0, LIMITS.reviewItemsMax);
  return {
    plus: cut(goals.filter((g) => g.done).map((g) => g.title)),
    minus: cut(goals.filter((g) => !g.done).map((g) => `${g.title} (pas terminé)`)),
  };
}

/** Lignes à envoyer : sans espaces superflus, sans lignes vides. */
export function cleanLines(lines: readonly string[]): string[] {
  return lines
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.slice(0, LIMITS.reviewItemMax))
    .slice(0, LIMITS.reviewItemsMax);
}
