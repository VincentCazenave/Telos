import { COMPANION_NOTIFICATIONS } from '@telos/shared';
import type { CompanionTexts } from '../companion-texts';

/** Tico : une petite flamme, énergique, coach. */
export const TICO: CompanionTexts = {
  pitch: "Plus qu'un objectif et la journée est pliée. On y va ?",
  intro:
    "Salut, moi c'est Tico ! Ici, tes objectifs s'emboîtent : chaque journée fait avancer ton mois, et chaque mois ton année.",
  firstGoal: 'Commence par une seule grande ambition. On découpera en mois ensemble ensuite.',
  reminders: 'Je te secoue un peu à 18 h pour tes objectifs, et à 21 h on fait le point. Deal ?',
  account: 'Dernière ligne droite : crée ton compte et on attaque !',
  guideWelcome: 'Bienvenue ! Petit tour express de l’app, 30 secondes chrono ?',
  guideEnd: 'C’est tout ! Allez, on allume la première mèche ?',
  firstDay: 'Premier jour, page blanche. Ajoute un objectif et on démarre fort !',
  greeting: "Plus qu'un objectif et la journée est pliée. On y va ?",
  tooManyGoals:
    'Wow, ça fait beaucoup ! Trop d’objectifs peut être contre-productif. On garde les plus importants ?',
  allDone: 'Journée pliée ! Tu as tout coché, respect.',
  eveningPrompt: 'Alors, cette journée ? Raconte-moi.',
  moodReplies: [
    'Journée rude… On rallume doucement demain, d’accord ?',
    'Petite flamme ce soir. Ça repartira, promis.',
    'Journée correcte. On attise un peu demain ?',
    'Ça crépite bien ! Belle journée.',
    'Feu d’artifice ! Tu as tout donné aujourd’hui.',
  ],
  essentialReminder: 'Il reste l’essentiel : {goal}. On l’allume avant ce soir ?',
  notifications: COMPANION_NOTIFICATIONS.tico,
};
