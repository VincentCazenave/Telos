# Connexion Google / Apple

Le code est prêt. Les boutons restent cachés tant que les identifiants ci-dessous ne sont pas renseignés.

## Comment ça marche

1. L'app ouvre la fenêtre Google ou Apple du téléphone (plugin `@capgo/capacitor-social-login`) et récupère un **jeton d'identité** (JWT signé par le fournisseur).
2. Elle l'envoie à `POST /auth/social` avec `{ provider, idToken }` et le profil choisi pendant l'onboarding.
3. L'API vérifie la signature avec les clés publiques du fournisseur, ainsi que l'émetteur, l'audience (nos client IDs), l'expiration et l'email vérifié (bibliothèque `jose`).
4. L'API retrouve ensuite le compte :
   - d'abord par identifiant Google ou Apple ;
   - sinon par email, et le compte existant est alors lié ;
   - sinon elle le crée.
5. Elle renvoie les jetons Telos habituels, avec `created: true` si le compte est nouveau.

Un compte créé avec Google ou Apple n'a pas de mot de passe. La connexion email répond alors « Email ou mot de passe incorrect ».

Apple n'est proposé que sur iPhone, et toujours au-dessus de Google : l'App Store l'impose dès qu'une connexion Google existe.

## À faire par Vincent

### Google (Google Cloud Console → API et services → Identifiants)

1. Créer un projet « Telos » et configurer l'écran de consentement OAuth (externe, nom Telos, email de contact).
2. Créer trois **ID client OAuth** :
   - **Application Web**. Son ID est le `googleWebClientId` de l'app.
   - **iOS**, avec le bundle `fr.telos.app`. Son ID est le `googleIosClientId`.
   - **Android**, avec le package `fr.telos.app` et l'empreinte SHA-1 de chaque clé de signature :
     - la clé de debug ;
     - la clé d'upload ;
     - la clé « App signing » de la Play Console.
3. Dans l'app, renseigner `apps/mobile/src/environments/environment.ts` :
   ```ts
   social: { googleWebClientId: '…apps.googleusercontent.com', googleIosClientId: '…' }
   ```
4. Sur iOS, ajouter dans `ios/App/App/Info.plist` un `CFBundleURLTypes` avec l'**ID client iOS inversé** (`com.googleusercontent.apps.…`).
5. Dans l'API (secret Scaleway), mettre les trois ID séparés par des virgules :
   `GOOGLE_CLIENT_IDS=<web>,<ios>,<android>`

### Apple (compte Apple Developer nécessaire)

1. Certificates, Identifiers & Profiles → l'App ID `fr.telos.app` → cocher **Sign in with Apple**.
2. Dans Xcode : Signing & Capabilities → **+ Capability → Sign in with Apple**.
3. Dans l'API : `APPLE_CLIENT_IDS=fr.telos.app`

Sur Android, Sign in with Apple n'est pas proposé : les stores ne l'exigent pas, et il faudrait une page de retour côté serveur.

## Tester

- `apps/api/src/auth/id-token.verifier.spec.ts` couvre la vérification des jetons avec des clés générées en local : audience, émetteur, expiration, email non vérifié.
- `apps/api/test/auth.e2e-spec.ts` couvre la création, la reconnexion, la liaison à un compte email et les refus.
- En vrai, il faut un téléphone (ou un simulateur iOS) avec les identifiants renseignés.
