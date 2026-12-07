import type { CompanionId } from './enums';

/**
 * Notifications écrites par le compagnon. Les trois premières servent aux
 * rappels (locaux ou push), les deux dernières seulement en push serveur.
 */
export const NOTIFICATION_KINDS = ['day', 'evening', 'month', 'wrap', 'correlations'] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export interface NotificationText {
  title: string;
  body: string;
}

export const COMPANION_NOTIFICATIONS: Record<
  CompanionId,
  Record<NotificationKind, NotificationText>
> = {
  grain: {
    day: {
      title: 'Grain',
      body: 'Un objectif coché, une feuille de plus. On jette un œil à ta journée ?',
    },
    evening: { title: 'Grain', body: 'La journée se pose. 30 secondes pour noter ton humeur ?' },
    month: { title: 'Grain', body: 'Le mois se termine. On regarde ce qui a poussé ?' },
    wrap: { title: 'Grain', body: 'Ton année a bien poussé. Viens voir ton wrap !' },
    correlations: {
      title: 'Grain',
      body: '60 jours d’humeurs ! Tu as débloqué tes corrélations.',
    },
  },
  tico: {
    day: { title: 'Tico', body: "Plus qu'un objectif et la journée est pliée. On y va ?" },
    evening: { title: 'Tico', body: 'Debrief du soir : ton humeur en 30 secondes, go !' },
    month: { title: 'Tico', body: 'Fin du mois ! On fait le bilan, le + et le − ?' },
    wrap: { title: 'Tico', body: 'Ton année en feu d’artifice : ton wrap est prêt !' },
    correlations: {
      title: 'Tico',
      body: '60 jours ! Tes corrélations sont débloquées, fonce voir.',
    },
  },
  nuee: {
    day: { title: 'Nuée', body: 'Une petite pause ? Regarde où en sont tes objectifs du jour.' },
    evening: { title: 'Nuée', body: 'La journée se termine. Comment tu te sens ce soir ?' },
    month: { title: 'Nuée', body: 'Un mois de plus. On prend un moment pour le bilan ?' },
    wrap: { title: 'Nuée', body: 'L’année s’achève. On regarde ensemble ton wrap ?' },
    correlations: {
      title: 'Nuée',
      body: 'Assez de jours pour y voir clair : tes corrélations sont là.',
    },
  },
  lumi: {
    day: {
      title: 'Lumi',
      body: 'Je brille plus fort à chaque objectif coché. On regarde ta journée ?',
    },
    evening: { title: 'Lumi', body: 'Je brille plus fort quand tu me racontes ta journée. 30 s ?' },
    month: { title: 'Lumi', body: 'Le mois s’éteint doucement. On allume le bilan ?' },
    wrap: { title: 'Lumi', body: 'J’ai illuminé ton année : ton wrap t’attend !' },
    correlations: { title: 'Lumi', body: 'Ding ! Tu as débloqué tes corrélations.' },
  },
};

/** Écran ouvert par un tap sur la notification. */
export function notificationRoute(kind: NotificationKind, periodKey: string): string {
  switch (kind) {
    case 'month':
      return `/tabs/mois/bilan/${periodKey}`;
    case 'wrap':
      return `/wrap/${periodKey}`;
    case 'correlations':
      return '/tabs/annee/correlations';
    default:
      return '/tabs/aujourdhui';
  }
}

/** Plateformes des appareils inscrits aux notifications push. */
export const PUSH_PLATFORMS = ['ios', 'android'] as const;
export type PushPlatform = (typeof PUSH_PLATFORMS)[number];
