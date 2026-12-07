import { COMPANION_NOTIFICATIONS } from '@telos/shared';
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
  guideWelcome: 'Bienvenue dans ton jardin ! Je te fais faire le tour en 30 secondes.',
  guideEnd: 'Voilà, tu connais tout le jardin. À toi de planter !',
  firstDay: 'La terre est prête. Ajoute ton premier objectif du jour, même tout petit.',
  greeting: 'Un objectif coché, une feuille de plus.',
  tooManyGoals:
    'Beaucoup de graines d’un coup… Trop d’objectifs peut être contre-productif. Garde l’essentiel ?',
  allDone: 'Tout est arrosé pour aujourd’hui. Bravo, ça pousse !',
  eveningPrompt: 'Comment a poussé ta journée ?',
  moodReplies: [
    'Les jours de pluie aussi font pousser. Repose-toi, je veille.',
    'Une journée en friche, ça arrive. Demain, on replante.',
    'Une journée tranquille. La graine pousse, même sans bruit.',
    'Belle pousse aujourd’hui. Je suis fier de toi.',
    'Quelle floraison ! Garde cette journée au chaud.',
  ],
  essentialReminder: 'Ta graine du jour attend encore un peu d’eau : {goal}. On s’en occupe ?',
  notifications: COMPANION_NOTIFICATIONS.grain,
};
