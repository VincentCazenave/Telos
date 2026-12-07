/**
 * Textes de l'interface, centralisés pour une traduction future.
 * Les répliques des compagnons ont leur propre fichier (lot 5).
 */
export const FR = {
  app: { name: 'Telos' },
  tabs: { today: "Aujourd'hui", month: 'Mois', year: 'Année', profile: 'Profil' },
  auth: {
    loginTitle: 'Content de te revoir',
    email: 'Email',
    password: 'Mot de passe',
    passwordHint: '8 caractères minimum',
    login: 'Se connecter',
    newHere: 'Nouveau sur Telos ?',
    start: 'Commencer',
    tagline: 'Tes objectifs, ton humeur, ton année.',
    invalid: (min: number) =>
      `Entre un email valide et un mot de passe de ${min} caractères minimum.`,
    logout: 'Se déconnecter',
  },
  onboarding: {
    stepLabel: (n: number, total: number) => `Étape ${n} sur ${total}`,
    back: 'Retour',
    chooseTitle: "Qui t'accompagne cette année ?",
    chooseHint:
      "Ton compagnon te fait visiter l'app et te parle dans tes rappels. Tu pourras en changer dans ton profil.",
    chooseCta: (name: string) => `C'est parti avec ${name}`,
    choose: (name: string) => `Choisir ${name}`,
    horizons: [
      { letter: 'A', title: "L'année", hint: 'Tes 3 à 5 grandes ambitions' },
      { letter: 'M', title: 'Le mois', hint: 'Les étapes pour y arriver' },
      { letter: 'J', title: 'Le jour', hint: "Ce que tu fais aujourd'hui" },
    ],
    evening: 'Et chaque soir, 30 secondes ensemble pour noter ton humeur et préparer demain.',
    next: 'Suivant',
    goalTitle: (year: string) => `Ton premier objectif pour ${year}`,
    goalLabel: "Mon objectif de l'année",
    goalIdeas: 'Idées',
    ideas: [
      'Courir un semi',
      'Lire 24 livres',
      "Apprendre l'espagnol",
      'Épargner 3 000 €',
      'Méditer',
    ],
    goalCta: 'Créer mon objectif',
    later: 'Plus tard',
    remindersTitle: 'Des rappels, au bon moment',
    reminderDay: '18 h · tes objectifs du jour',
    reminderEvening: '21 h · ta soirée en 30 secondes',
    reminderMonth: 'Le bilan du mois, si tu veux (dans ton profil)',
    remindersCta: 'Activer les rappels',
    remindersSkip: 'Pas maintenant',
    remindersDenied:
      'Les notifications sont bloquées. Tu pourras les activer dans les réglages du téléphone.',
    accountTitle: 'Sauvegarde ta progression',
    accountCta: 'Créer mon compte',
    haveAccount: "J'ai déjà un compte",
    goalFailed:
      "Ton compte est créé, mais ton objectif n'a pas pu être enregistré. Ajoute-le depuis l'onglet Année.",
  },
  errors: {
    network: 'Impossible de joindre Telos. Vérifie ta connexion.',
    unknown: 'Une erreur est survenue. Réessaie dans un instant.',
    sessionExpired: 'Ta session a expiré, reconnecte-toi.',
  },
  placeholders: {
    today: 'Tes objectifs du jour arrivent bientôt.',
    month: 'Le mois, sa progression et son bilan arrivent bientôt.',
    year: "L'année et ta grille d'humeurs arrivent bientôt.",
  },
  profile: {
    title: 'Profil',
    theme: 'Thème',
    themes: { system: 'Auto', light: 'Clair', dark: 'Sombre' },
  },
} as const;
