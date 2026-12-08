# Sortie sur les stores

## Tester tout de suite sur Android (sans compte)

**Actions → APK Android de test → Run workflow**, avec l'URL de l'API. Le workflow génère le projet Android, construit un APK de debug et le met en pièce jointe du run (« telos-debug-apk »). L'installer sur un téléphone Android (autoriser les sources inconnues).

## En local

Prérequis : Node 24 pour le CLI Capacitor 9, Android Studio (Android) ou un Mac avec Xcode (iOS).

```bash
npm ci
npm run build -w @telos/shared
cd apps/mobile
npx ng build
npx cap add android   # ou ios, une seule fois
npx cap sync
npx cap open android  # ou ios
```

Les dossiers `android/` et `ios/` ne sont pas encore versionnés : on les ajoutera au dépôt quand on réglera icônes, écrans de démarrage et signature.

## Avant la publication

- [ ] Compte **Apple Developer** (99 $/an) et **Google Play Console** (25 $ une fois).
- [ ] Builds iOS : un Mac avec Xcode, ou un service cloud (runners macOS GitHub Actions, Codemagic, Appflow).
- [ ] Icône de l'app et écran de démarrage (`@capacitor/assets`), à partir d'un compagnon.
- [ ] Identifiant définitif de l'app (`fr.telos.app` aujourd'hui, dans `capacitor.config.ts`).
- [ ] URL de l'API de production dans `environment.ts`.
- [ ] **CGU et politique de confidentialité** : texte dans `packages/shared/src/legal.ts`, affiché dans l'app (`/legal/cgu`, `/legal/confidentialite`) et servi en public par l'API (`https://<api>/legal/confidentialite`, à donner aux stores). **Compléter `LEGAL_PUBLISHER`** (éditeur, adresse, email de contact) et faire relire par un juriste si possible.
- [ ] Export des données (Profil → Exporter mes données) et suppression du compte : déjà dans l'app.
- [ ] Fiches des stores : captures (voir `/mnt/project-files/captures` du projet), description, mots-clés.
- [ ] Formulaire « App Privacy » (Apple) et « Data safety » (Google).
- [ ] Test interne : TestFlight (iOS) et piste de test interne (Android).

Déjà fait dans l'app : suppression du compte et de toutes les données depuis le Profil (exigée par Apple), rappels en notifications locales sans serveur, aucun traceur publicitaire.
