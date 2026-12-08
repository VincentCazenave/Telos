/** Limites de saisie, appliquées côté API (DTO) et côté app (formulaires). */
export const LIMITS = {
  goalTitleMax: 120,
  goalDescriptionMax: 500,
  dayNoteMax: 280,
  reviewItemMax: 280,
  reviewItemsMax: 20,
  passwordMin: 8,
  nameMax: 60,
  /** Plafond technique d'objectifs par jour. */
  dailyGoalsMax: 20,
  /** Au-delà, le compagnon prévient que trop d'objectifs peut être contre-productif. */
  dailyGoalsWarningThreshold: 5,
  /** Objectifs « essentiels » (étoile) par période, quel que soit l'horizon. */
  essentialMax: 3,
  /** Jours d'historique d'humeur avant de débloquer les corrélations (V2). */
  correlationMinDays: 60,
  /** Mot de passe oublié : code à 6 chiffres, valable 15 min, 5 essais. */
  resetCodeLength: 6,
  resetCodeMinutes: 15,
  resetCodeAttempts: 5,
  /** Saisie vocale : taille maximale de l'enregistrement (octets) et durée (secondes). */
  voiceMaxBytes: 10 * 1024 * 1024,
  voiceMaxSeconds: 120,
  /** Saisie vocale (version premium) : récits par jour, dans le fuseau de l'utilisateur. */
  voicePerDay: 3,
  /** Objectifs pour demain qu'un récit vocal peut proposer. */
  voiceTomorrowMax: 5,
} as const;

export type DailyGoalsStatus = 'ok' | 'warning' | 'full';

/** Indique si l'utilisateur peut encore ajouter un objectif du jour, et s'il faut le prévenir. */
export function dailyGoalsStatus(count: number): DailyGoalsStatus {
  if (count >= LIMITS.dailyGoalsMax) return 'full';
  if (count >= LIMITS.dailyGoalsWarningThreshold) return 'warning';
  return 'ok';
}
