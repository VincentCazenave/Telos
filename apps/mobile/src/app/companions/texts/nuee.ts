import type { CompanionTexts } from '../companion-texts';

/** Nuée : un petit nuage, rêveuse, introspective. */
export const NUEE: CompanionTexts = {
  pitch: 'La journée se termine. Comment tu te sens ce soir ?',
  intro:
    "Bonjour, moi c'est Nuée. Ici, on avance doucement : tes journées dessinent ton mois, et tes mois dessinent ton année.",
  firstGoal:
    'Prends le temps de choisir une seule grande envie pour cette année. Le reste viendra.',
  reminders:
    'Je flotterai près de toi à 18 h pour tes objectifs, et à 21 h pour écouter ta soirée.',
  account: 'Un compte, et tout ce que tu me confies sera gardé au chaud.',
  firstDay: 'Le ciel est dégagé. Quel petit pas pour aujourd’hui ?',
  greeting: 'Prends une seconde pour toi. Qu’est-ce qui compte aujourd’hui ?',
  tooManyGoals:
    'Ça fait beaucoup de nuages dans le ciel… Trop d’objectifs peut être contre-productif.',
  allDone: 'Tout est fait. Tu peux souffler, c’était une belle journée.',
  eveningPrompt: 'Comment tu te sens ce soir ?',
  moodReplies: [
    'Il a plu fort aujourd’hui. Je reste près de toi.',
    'Un ciel un peu gris. Ça passera, comme les nuages.',
    'Un ciel calme. Parfois, c’est très bien comme ça.',
    'Quelques éclaircies, c’est doux à entendre.',
    'Grand ciel bleu ! Savoure cette journée.',
  ],
  notifications: {
    day: { title: 'Nuée', body: 'Une petite pause ? Regarde où en sont tes objectifs du jour.' },
    evening: { title: 'Nuée', body: 'La journée se termine. Comment tu te sens ce soir ?' },
    month: { title: 'Nuée', body: 'Un mois de plus. On prend un moment pour le bilan ?' },
  },
};
