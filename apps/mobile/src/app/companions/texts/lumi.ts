import { COMPANION_NOTIFICATIONS } from '@telos/shared';
import type { CompanionTexts } from '../companion-texts';

/** Lumi : une luciole, curieuse, joueuse. */
export const LUMI: CompanionTexts = {
  pitch: 'Je brille plus fort quand tu me racontes ta journée. 30 s ?',
  intro:
    "Coucou, moi c'est Lumi ! Ici, chaque petite lumière compte : tes journées éclairent ton mois, et tes mois ton année.",
  firstGoal: 'Allume une seule grande lumière pour cette année. Je t’aiderai à la faire briller.',
  reminders: 'Je viendrai clignoter à 18 h pour tes objectifs, et à 21 h pour ta soirée !',
  account: 'Crée ton compte, et je garde toutes tes lumières allumées.',
  guideWelcome: 'Bienvenue ! Suis ma lumière, je te montre l’essentiel en 30 secondes.',
  guideEnd: 'C’est tout pour la visite. À toi de briller !',
  firstDay: 'Tout est encore éteint ici… Ajoute un objectif pour allumer la journée !',
  greeting: 'Je brille plus fort à chaque objectif coché. On en allume un ?',
  tooManyGoals:
    'Ça clignote de partout ! Trop d’objectifs peut être contre-productif. On en garde moins ?',
  allDone: 'Tout brille ! Tous tes objectifs du jour sont faits.',
  eveningPrompt: 'Je brille plus fort quand tu me racontes ta journée.',
  moodReplies: [
    'Journée sombre… Je garde une petite lumière allumée pour toi.',
    'Je brille un peu moins ce soir, mais je suis là.',
    'Une lueur tranquille. Demain, on éclaire un peu plus.',
    'Tu me fais briller ! Belle journée.',
    'Je scintille de partout ! Quelle journée !',
  ],
  essentialReminder: 'Une petite lumière sur l’essentiel du jour : {goal}. Il est encore temps !',
  notifications: COMPANION_NOTIFICATIONS.lumi,
};
