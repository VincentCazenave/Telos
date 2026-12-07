import { FR } from '../i18n/fr';

/** Une étape de la visite : un élément mis en lumière (ou aucun) et ce qu'en dit le compagnon. */
export interface GuideStep {
  /** Sélecteur CSS de l'élément à montrer ; absent pour l'accueil et la fin. */
  target?: string;
  title: string;
  text: string;
}

const t = FR.guide;

/** La visite se fait sur l'onglet Aujourd'hui : les autres onglets sont montrés dans la barre. */
export const GUIDE_STEPS: readonly GuideStep[] = [
  { title: t.welcomeTitle, text: '' }, // texte du compagnon
  { target: '[data-guide="add"]', title: t.addTitle, text: t.add },
  { target: '[data-guide="today"]', title: t.todayTitle, text: t.today },
  { target: '[data-guide="evening"]', title: t.eveningTitle, text: t.evening },
  { target: 'ion-tab-button[tab="mois"]', title: t.monthTitle, text: t.month },
  { target: 'ion-tab-button[tab="annee"]', title: t.yearTitle, text: t.year },
  { target: 'ion-tab-button[tab="profil"]', title: t.profileTitle, text: t.profile },
  { title: t.endTitle, text: '' }, // texte du compagnon
];
