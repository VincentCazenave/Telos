/**
 * Textes de l'interface, centralisés pour une traduction future.
 * Les répliques des compagnons ont leur propre fichier (lot 5).
 */
export const FR = {
  app: { name: 'Telos' },
  tabs: { today: "Aujourd'hui", month: 'Mois', year: 'Année', profile: 'Profil' },
  auth: {
    loginTitle: 'Content de te revoir',
    registerTitle: 'Crée ton compte',
    email: 'Email',
    password: 'Mot de passe',
    passwordHint: '8 caractères minimum',
    login: 'Se connecter',
    register: 'Créer mon compte',
    switchToRegister: 'Pas encore de compte ? Inscris-toi',
    switchToLogin: "J'ai déjà un compte",
    logout: 'Se déconnecter',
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
