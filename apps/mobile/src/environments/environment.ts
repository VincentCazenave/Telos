/** Production : URL de l'API sur Scaleway, renseignée au lot 8. */
export const environment = {
  production: true,
  apiUrl: 'https://api.telos.app',
  /**
   * Connexion Google / Apple (V2) : les boutons n'apparaissent que si googleWebClientId est renseigné (Apple s'ajoute sur iPhone).
   * Voir docs/connexion-sociale.md.
   */
  social: {
    /** Client ID OAuth « Application Web » de Google : c'est l'audience du jeton vérifiée par l'API. */
    googleWebClientId: '',
    /** Client ID OAuth iOS de Google. */
    googleIosClientId: '',
  },
};
