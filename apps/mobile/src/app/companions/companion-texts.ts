import type { NotificationKind, NotificationText } from '@telos/shared';

/** Répliques d'un compagnon. `{name}` est remplacé par le prénom quand il est connu. */
export interface CompanionTexts {
  /** Choix du compagnon (onboarding, étape 1). */
  pitch: string;
  /** Présentation de l'app (étape 2). */
  intro: string;
  /** Conseil pour le premier objectif annuel (étape 3). */
  firstGoal: string;
  /** Demande d'autorisation des rappels (étape 4). */
  reminders: string;
  /** Création du compte (étape 5). */
  account: string;
  /** Visite guidée à la première connexion : accueil, puis dernier mot. */
  guideWelcome: string;
  guideEnd: string;
  /** Aujourd'hui, premier jour, aucun objectif. */
  firstDay: string;
  /** Aujourd'hui, en journée. */
  greeting: string;
  /** Au-delà de 5 objectifs dans la journée. */
  tooManyGoals: string;
  /** Tous les objectifs du jour sont cochés. */
  allDone: string;
  /** Saisie du soir. */
  eveningPrompt: string;
  /** Réaction à l'humeur choisie le soir, de 1 (très dur) à 5 (super). */
  moodReplies: readonly [string, string, string, string, string];
  /** Rappel de 18 h quand un objectif essentiel n'est pas coché ; `{goal}` est son titre. */
  essentialReminder: string;
  /** Notifications (rappels locaux et push), partagées avec l'API. */
  notifications: Record<NotificationKind, NotificationText>;
}
