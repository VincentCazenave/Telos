import { LIMITS } from './limits';
import { daysBetween } from './period';

export interface CorrelationsAvailability {
  unlocked: boolean;
  /** Jours restants avant le déblocage (0 une fois débloqué). */
  daysRemaining: number;
}

/**
 * Les corrélations humeur / objectifs (V2) restent floutées tant qu'il n'y a pas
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
