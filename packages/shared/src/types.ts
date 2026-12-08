import type { CompanionId, DayEntrySource, Horizon, Mood, Plan, ThemePreference } from './enums';

/** Identifiant MongoDB sérialisé en chaîne. */
export type Id = string;
/** Date ISO 8601 sérialisée (ex. '2026-12-07T17:06:13.000Z'). */
export type IsoDateTime = string;
/** 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD' selon l'horizon. */
export type PeriodKey = string;
/** Heure locale 'HH:mm'. */
export type LocalTime = string;

export interface ReminderSettings {
  /** Rappel des objectifs du jour, null si désactivé. */
  dayAt: LocalTime | null;
  /** Rappel du soir (humeur, note, objectifs de demain), null si désactivé. */
  eveningAt: LocalTime | null;
  /** Rappel du bilan le dernier jour du mois. */
  monthEnabled: boolean;
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  dayAt: '18:00',
  eveningAt: '21:00',
  monthEnabled: false,
};

/** Utilisateur tel que renvoyé par GET /me (jamais le hash du mot de passe). */
export interface User {
  id: Id;
  email: string;
  name?: string;
  companion: CompanionId;
  theme: ThemePreference;
  reminders: ReminderSettings;
  /** Fuseau IANA, ex. 'Europe/Paris'. */
  timezone: string;
  /** Offre : la saisie vocale est réservée à `premium`. */
  plan: Plan;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface Goal {
  id: Id;
  userId: Id;
  title: string;
  description?: string;
  horizon: Horizon;
  periodKey: PeriodKey;
  /** Objectif de l'horizon supérieur que celui-ci fait avancer. */
  parentId?: Id;
  done: boolean;
  doneAt?: IsoDateTime;
  /** Marqué d'une étoile : un des 1 à 3 objectifs essentiels de la période. */
  essential: boolean;
  order: number;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface DayEntry {
  id: Id;
  userId: Id;
  /** 'YYYY-MM-DD' dans le fuseau de l'utilisateur. */
  date: PeriodKey;
  mood: Mood;
  note?: string;
  source: DayEntrySource;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface MonthReview {
  id: Id;
  userId: Id;
  /** 'YYYY-MM'. */
  month: PeriodKey;
  plus: string[];
  minus: string[];
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface Progress {
  total: number;
  done: number;
  /** Entier de 0 à 100. */
  percent: number;
}

/** Format d'erreur uniforme de l'API. */
export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** GET /wrap/:year : données brutes d'une année pour le wrap annuel. */
/** Export complet des données d'un compte (droit d'accès et portabilité RGPD). */
export interface AccountExport {
  format: 'telos-export';
  version: 1;
  exportedAt: IsoDateTime;
  user: User;
  goals: Goal[];
  days: DayEntry[];
  reviews: MonthReview[];
}

export interface YearData {
  /** 'YYYY'. */
  year: PeriodKey;
  /** Objectifs des trois horizons de l'année. */
  goals: Goal[];
  days: DayEntry[];
  reviews: MonthReview[];
}

/**
 * POST /voice/evening : ce que l'IA a compris du récit vocal du soir.
 * C'est une proposition : l'app la montre, l'utilisateur corrige puis enregistre.
 */
export interface VoiceEveningProposal {
  /** Texte transcrit (l'audio n'est jamais conservé). */
  transcript: string;
  /** Humeur devinée, ou null si le récit ne permet pas de la deviner. */
  mood: Mood | null;
  /** Résumé court de la journée, pour la note du soir. */
  note: string | null;
  /** Objectifs du jour (parmi ceux envoyés) que le récit dit faits. */
  doneGoalIds: Id[];
  /** Objectifs évoqués pour demain, à créer. */
  tomorrowGoals: string[];
}

/** GET /voice/status : la saisie vocale est-elle disponible pour cet utilisateur ? */
export interface VoiceStatus {
  /** Service configuré sur le serveur. */
  enabled: boolean;
  /** L'utilisateur a la version premium (seule à donner accès au vocal). */
  premium: boolean;
  /** Récits encore possibles aujourd'hui (fuseau de l'utilisateur). */
  remainingToday: number;
}
