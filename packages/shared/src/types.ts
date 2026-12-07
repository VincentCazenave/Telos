import type { CompanionId, DayEntrySource, Horizon, Mood, ThemePreference } from './enums';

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
export interface YearData {
  /** 'YYYY'. */
  year: PeriodKey;
  /** Objectifs des trois horizons de l'année. */
  goals: Goal[];
  days: DayEntry[];
  reviews: MonthReview[];
}
