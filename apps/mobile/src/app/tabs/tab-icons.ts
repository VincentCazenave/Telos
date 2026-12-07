/**
 * Icônes des onglets, dessinées pour Telos (trait rond, un peu irrégulier) plutôt
 * que la bibliothèque d'icônes générique. Chemins en viewBox 24 × 24, trait seul.
 */
export const TAB_ICONS = {
  /** Soleil qui se lève sur l'horizon. */
  today: [
    'M2.8 17.6c6.2-.3 12.2-.3 18.4.1',
    'M7.2 17.4c-.2-2.9 2-5.3 4.8-5.3 2.9 0 5 2.4 4.8 5.4',
    'M12 4.6v2.6',
    'M5.3 8.2l1.8 1.7',
    'M18.8 8.1l-1.9 1.8',
    'M5.4 21h13.2',
  ],
  /** Page de calendrier, coin corné, et une case cochée. */
  month: [
    'M5 6.2c0-.9.7-1.6 1.6-1.6h10.9c.9 0 1.5.7 1.5 1.6v8.6l-5 5H6.6c-.9 0-1.6-.7-1.6-1.6z',
    'M14 19.8v-3.4c0-.9.6-1.5 1.5-1.5H19',
    'M8.6 3v3.2',
    'M15.4 3v3.2',
    'M8.4 12.3l1.5 1.5 3-3.3',
  ],
  /** Grille de l'année : des jours en petites pastilles. */
  year: [
    'M5.5 5.6h.1',
    'M12 5.4h.1',
    'M18.5 5.7h.1',
    'M5.6 12h.1',
    'M12.1 12.1h.1',
    'M18.4 11.9h.1',
    'M5.4 18.4h.1',
    'M12 18.6h.1',
    'M18.6 18.3h.1',
  ],
  /** Petite tête ronde, comme les compagnons. */
  profile: [
    'M12 3.6c4.4-.1 7.9 3.6 7.8 8.2-.1 4.6-3.6 8.6-7.9 8.6-4.3 0-7.8-3.9-7.7-8.6.1-4.6 3.5-8.1 7.8-8.2z',
    'M9.4 10.6v.9',
    'M14.6 10.6v.9',
    'M9.6 14.6c1.4 1.2 3.3 1.2 4.8 0',
  ],
} as const;

export type TabIcon = keyof typeof TAB_ICONS;
