# Notifications push serveur

Le code est prêt mais désactivé (`pushEnabled: false` dans l'app, variables vides côté API). Tant que c'est le cas, les **rappels locaux** de la V1 continuent de marcher comme avant.

## Ce que ça change pour l'utilisateur

Avec le push, c'est le serveur qui envoie les rappels, toujours écrits par le compagnon, et **seulement s'il reste quelque chose à faire** :

| Notification      | Quand (heure locale)                   | Envoyée si…                                                 |
| ----------------- | -------------------------------------- | ----------------------------------------------------------- |
| Objectifs du jour | heure du profil (18 h par défaut)      | il reste un objectif du jour à cocher, ou aucun n'est prévu |
| Soirée            | heure du profil (21 h par défaut)      | l'humeur du jour n'est pas notée                            |
| Bilan du mois     | dernier jour du mois, 20 h (si activé) | le bilan n'est pas encore écrit                             |
| Wrap annuel       | 1er décembre, 11 h                     | toujours                                                    |
| Corrélations      | à midi, le jour des 60 jours d'humeurs | une seule fois dans la vie du compte                        |

Un tap ouvre le bon écran. Quand le téléphone est inscrit, les rappels locaux sont annulés pour éviter les doublons. Si l'inscription échoue (pas de réseau, permission refusée), les rappels locaux restent.

## Comment ça marche

- **App** : `@capacitor/push-notifications` récupère le jeton du téléphone et l'envoie à `PUT /devices` `{ token, platform }`. À la déconnexion, l'app appelle `DELETE /devices/:token`.
- **API** : `POST /push/tick` `{ secret }` calcule pour chaque utilisateur les notifications dues :
  - l'heure locale vient du fuseau du profil : c'est la seule exception à la règle « le serveur ne calcule pas aujourd'hui » ;
  - chaque notification a une fenêtre d'une heure après son heure prévue ;
  - un marqueur `lastPush` empêche les doublons.
- **Envoi** :
  - Android passe par Firebase Cloud Messaging (API HTTP v1) ;
  - iOS passe par APNs en HTTP/2, avec une clé `.p8` ;
  - un jeton refusé par le fournisseur (appli désinstallée) est supprimé.

## À faire par Vincent

### Firebase (Android)

1. https://console.firebase.google.com : créer un projet Telos, puis ajouter une app Android `fr.telos.app`.
2. Télécharger `google-services.json` et le placer dans `apps/mobile/android/app/`.
3. Paramètres du projet → Comptes de service → **Générer une nouvelle clé privée**. Encoder le fichier JSON en base64 (`base64 -w0 fichier.json`) et le mettre dans le secret Scaleway `FCM_SERVICE_ACCOUNT`.

### Apple (iOS, compte Developer nécessaire)

1. Certificates, Identifiers & Profiles → Keys → **+** → cocher _Apple Push Notifications service (APNs)_ → télécharger la clé `.p8`.
2. Mettre dans les secrets Scaleway :
   - `APNS_KEY` : la clé `.p8` encodée en base64 ;
   - `APNS_KEY_ID` : l'identifiant de la clé ;
   - `APNS_TEAM_ID` : l'identifiant de l'équipe ;
   - `APNS_PRODUCTION` : `true` pour TestFlight et l'App Store.
3. Dans Xcode : Signing & Capabilities → **+ Push Notifications** et **Background Modes → Remote notifications**.

### Déclencheur toutes les 15 minutes (Scaleway)

1. Générer un secret (`openssl rand -hex 32`) et le mettre dans `PUSH_CRON_SECRET`.
2. Conteneur `telos-api` → **Déclencheurs** → CRON `*/15 * * * *`, chemin `/push/tick`, arguments JSON `{"secret": "<le secret>"}`.

### Activer dans l'app

Passer `pushEnabled: true` dans `apps/mobile/src/environments/environment.ts`, puis lancer `npx cap sync`.
