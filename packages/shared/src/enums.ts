/** Horizon d'un objectif. Telos n'en a que trois : année, mois, jour. */
export const HORIZONS = ['year', 'month', 'day'] as const;
export type Horizon = (typeof HORIZONS)[number];

/** Horizon parent : un objectif du jour fait avancer un objectif du mois, etc. */
export const PARENT_HORIZON: Record<Horizon, Horizon | null> = {
  day: 'month',
  month: 'year',
  year: null,
};

/** Humeur du jour, de 1 (très dur) à 5 (super). */
export const MOODS = [1, 2, 3, 4, 5] as const;
export type Mood = (typeof MOODS)[number];

export const MOOD_LABELS: Record<Mood, string> = {
  1: 'Très dur',
  2: 'Bof',
  3: 'Neutre',
  4: 'Bien',
  5: 'Super',
};

/** Compagnons proposés à l'onboarding. */
export const COMPANIONS = ['grain', 'tico', 'nuee', 'lumi'] as const;
export type CompanionId = (typeof COMPANIONS)[number];

export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

/** Offre de l'utilisateur. Le contenu premium (dont la saisie vocale) reste à compléter. */
export const PLANS = ['free', 'premium'] as const;
export type Plan = (typeof PLANS)[number];

export const DAY_ENTRY_SOURCES = ['manual', 'voice'] as const;
export type DayEntrySource = (typeof DAY_ENTRY_SOURCES)[number];

export function isHorizon(value: unknown): value is Horizon {
  return typeof value === 'string' && (HORIZONS as readonly string[]).includes(value);
}

export function isMood(value: unknown): value is Mood {
  return typeof value === 'number' && (MOODS as readonly number[]).includes(value);
}

export function isCompanionId(value: unknown): value is CompanionId {
  return typeof value === 'string' && (COMPANIONS as readonly string[]).includes(value);
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/** Fournisseurs de connexion en plus de l'email (V2). Apple est obligatoire dès que Google est proposé. */
export const AUTH_PROVIDERS = ['google', 'apple'] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];
