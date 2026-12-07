export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000',
  /** Laisser vide en local : les boutons Google / Apple restent cachés. */
  social: {
    googleWebClientId: '',
    googleIosClientId: '',
  },
  /**
   * Notifications push serveur (V2). À passer à true une fois Firebase configuré
   * (google-services.json, clé APNs) : sur Android, s'inscrire sans Firebase plante l'app.
   * Voir docs/notifications-push.md.
   */
  pushEnabled: false,
};
