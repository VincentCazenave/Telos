import type { CompanionTexts } from '../companion-texts';

/** Grain : une graine, patient, jardinier. */
export const GRAIN: CompanionTexts = {
  pitch: 'Un objectif coché, une feuille de plus.',
  intro:
    "Salut, moi c'est Grain ! Ici, tout pousse ensemble : chaque journée nourrit ton mois, et chaque mois ton année.",
  firstGoal: 'Plante une seule grande graine pour commencer. On la fera pousser mois après mois.',
  reminders:
    'Je passerai te voir deux fois par jour, en douceur : à 18 h pour tes objectifs, à 21 h pour ta soirée.',
  account: 'Dernière étape : un compte pour que rien de ce qu’on plante ne se perde.',
  firstDay: 'La terre est prête. Ajoute ton premier objectif du jour, même tout petit.',
  greeting: 'Un objectif coché, une feuille de plus.',
  tooManyGoals:
    'Beaucoup de graines d’un coup… Trop d’objectifs peut être contre-productif. Garde l’essentiel ?',
  allDone: 'Tout est arrosé pour aujourd’hui. Bravo, ça pousse !',
  eveningPrompt: 'Comment a poussé ta journée ?',
  notifications: {
    day: {
      title: 'Grain',
      body: 'Un objectif coché, une feuille de plus. On jette un œil à ta journée ?',
    },
    evening: { title: 'Grain', body: 'La journée se pose. 30 secondes pour noter ton humeur ?' },
    month: { title: 'Grain', body: 'Le mois se termine. On regarde ce qui a poussé ?' },
  },
};
