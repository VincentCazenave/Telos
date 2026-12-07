import { COMPANION_NOTIFICATIONS } from '@telos/shared';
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
  guideWelcome: 'Bienvenue… Je te fais visiter tout doucement, ça prend 30 secondes.',
  guideEnd: 'Tu connais les lieux maintenant. Je flotte pas loin si besoin.',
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
  essentialReminder: 'Doucement… l’essentiel d’aujourd’hui t’attend encore : {goal}.',
  notifications: COMPANION_NOTIFICATIONS.nuee,
};
