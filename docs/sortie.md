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

Les dossiers `android/` et `ios/` sont versionnés. Ne pas relancer `cap add` : `npx cap sync` suffit.

Icône et écran de démarrage : `npm run icones -w @telos/mobile` redessine Grain dans `apps/mobile/assets/` puis génère toutes les tailles Android et iOS.

## Builds signés sans Mac

Trois workflows à lancer à la main (**Actions → … → Run workflow**). Ils lisent la variable du dépôt `API_URL` (Settings → Secrets and variables → Actions → Variables) et utilisent l'environnement GitHub `production`.

| Workflow                     | Ce qu'il fait                                                                                  | Secrets                                                                                                                                   |
| ---------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **iOS vers TestFlight**      | Archive signée sur un runner macOS GitHub (gratuit, dépôt public), envoi direct sur TestFlight | `APPSTORE_API_KEY_ID`, `APPSTORE_ISSUER_ID`, `APPSTORE_API_KEY_P8`, `APPLE_TEAM_ID`                                                       |
| **Android pour Google Play** | AAB signé en pièce jointe du run ; envoi automatique si le compte de service existe            | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `PLAY_SERVICE_ACCOUNT_JSON` (option) |
| **Site (GitHub Pages)**      | Publie `site/` : accueil, politique de confidentialité, aide                                   | aucun                                                                                                                                     |

Le numéro de build (iOS) et le `versionCode` (Android) sont le numéro du run : ils augmentent tout seuls.

### Clé API App Store Connect (iOS)

1. App Store Connect → **Utilisateurs et accès → Intégrations → Clés API App Store Connect** → générer une clé avec le rôle **Admin** (nécessaire pour que Xcode crée le certificat de distribution dans le cloud).
2. Noter l'**ID de la clé** et l'**ID de l'émetteur**, télécharger le fichier `.p8` (une seule fois possible).
3. L'**ID d'équipe** se lit dans developer.apple.com → Membership.
4. Créer l'app dans App Store Connect avec l'identifiant de bundle `fr.telos.app` avant le premier envoi.

### Keystore Android

Une seule fois, sur le PC (le `keytool` d'Android Studio est dans `jbr/bin`) :

```bash
keytool -genkeypair -v -keystore telos.keystore -alias telos -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 telos.keystore   # PowerShell : [Convert]::ToBase64String([IO.File]::ReadAllBytes("telos.keystore"))
```

Garder `telos.keystore` et ses mots de passe dans un gestionnaire de mots de passe : sans lui, plus de mise à jour possible (sauf si la signature Play App Signing est activée, ce qui est le cas par défaut). Le premier AAB s'envoie à la main dans la Play Console, dans la piste de **test fermé**.

## Avant la publication

- [ ] Compte **Apple Developer** (99 $/an) et **Google Play Console** (25 $ une fois).
- [x] Builds iOS et Android signés depuis GitHub Actions (voir plus haut).
- [x] Icône de l'app et écran de démarrage, à partir de Grain.
- [ ] Identifiant définitif de l'app (`fr.telos.app` aujourd'hui, dans `capacitor.config.ts`).
- [ ] Variable du dépôt `API_URL` (URL de l'API de production), lue par les workflows.
- [ ] **Politique de confidentialité** : rédigée dans `site/confidentialite.html`, compléter les champs entre crochets (EURL, email) puis publier.
- [ ] Fiches des stores : captures (voir `/mnt/project-files/captures` du projet), description, mots-clés.
- [ ] Formulaire « App Privacy » (Apple) et « Data safety » (Google).
- [ ] Test : TestFlight (iOS) et piste de **test fermé** Android avec au moins 12 testeurs pendant 14 jours (règle des nouveaux comptes personnels Google).

Déjà fait dans l'app : suppression du compte et de toutes les données depuis le Profil (exigée par Apple), rappels en notifications locales sans serveur, aucun traceur publicitaire.
