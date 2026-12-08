# Telos — app mobile d'objectifs, d'humeur et de bilans

> _Telos_ (grec ancien) : la fin visée, le but ultime.

Ce fichier est le brief du projet pour Claude Code : produit, périmètre, stack et conventions. Le plan détaillé et les maquettes sont dans :

- Plan de développement : https://claude.ai/artifact/Fy7zZSnB3hUPyApYverchc
- Maquettes (DA, compagnons, 16 écrans V1) : https://claude.ai/artifact/VUBaoTVjaKVPLfqsrxaj5N
- Résumé de la DA dans le dépôt : [`docs/design.md`](docs/design.md)

---

## 1. Le produit

Telos est une application **mobile uniquement** (iOS + Android, pas de version ordinateur) pour :

- se fixer des objectifs sur **trois horizons seulement** : année, mois, jour, liés entre eux (un objectif du jour fait avancer un objectif du mois, qui fait avancer un objectif de l'année) ;
- noter son **humeur chaque soir** sur 5 niveaux, avec une grille de l'année (une case par jour) ;
- faire un **bilan du mois** en + et −, prérempli à partir des objectifs ;
- être accompagné par un **compagnon** choisi à l'inscription, qui présente l'app, guide l'utilisateur et lui parle dans les rappels.

Principe directeur : **simple et rapide**. Ouvrir l'app, cocher, noter sa soirée en 30 secondes, refermer.

---

## 2. Périmètre

### V1

1. **Compte** : inscription et connexion email + mot de passe, déconnexion, suppression du compte et de toutes ses données (obligatoire App Store).
2. **Onboarding en 5 étapes, avant le compte** : choix du compagnon → présentation de l'app → premier objectif annuel → autorisation des rappels → création du compte pour sauvegarder.
3. **Objectifs** année / mois / jour : créer, modifier, cocher, supprimer, rattacher à un objectif parent.
4. **Progression** en % par période.
5. **Humeur du jour** (5 niveaux) + note courte, et **grille de l'année en humeurs**.
6. **Bilan du mois** + et −, prérempli.
7. **Rappels** en notifications locales, écrits par le compagnon : objectifs du jour (18 h), soirée (21 h), bilan de fin de mois (désactivé par défaut).
8. **Thèmes clair et sombre** (suit le système, forçable dans le profil).
9. **4 compagnons** × 5 états d'humeur, animés en code.

### Règles produit décidées

- Pas de limite stricte d'objectifs par jour : plafond technique à **20**. Au-delà de **5**, le compagnon prévient que trop d'objectifs peut être contre-productif.
- Objectifs **essentiels** (étoile) : 3 au plus par période (422 au-delà), listés en premier ; le rappel de 18 h cite l'essentiel du jour non coché.
- Saisie vocale : **version premium uniquement** (`User.plan`), **2 min** par récit, **3 récits par jour** (fuseau de l'utilisateur). Service : Scaleway Generative APIs.
- Le sélecteur d'humeur montre **les 5 états du compagnon choisi**, avec libellé et couleur (jamais la couleur seule).

### V2 (ne pas développer maintenant)

- Saisie vocale du soir (l'IA extrait humeur, objectifs cochés, bilan). Service de transcription à choisir plus tard.
- Corrélations humeur / objectifs : affichées floutées avec « Pas assez de données : encore X jours » jusqu'à **60 jours** d'historique, puis pop-up « Tu as débloqué tes corrélations ».
- Wrap annuel façon « Spotify Wrapped », avant décembre 2027.
- Connexion Google / Apple (si Google, Apple impose « Sign in with Apple »).
- Notifications push serveur.

### Plus tard / hors objectif

Habitudes récurrentes, social, défis, badges. Modèle économique : freemium, contenu à définir.

Si une demande sort de ce périmètre, le signaler avant de coder.

---

## 3. Stack technique

| Couche          | Choix                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Langage         | **TypeScript ~6.0** strict partout (Angular 22 impose TS 6.0)                                                                         |
| Mobile          | **Ionic + Angular** (standalone components, signals) + **Capacitor** iOS/Android ; notifications via `@capacitor/local-notifications` |
| Backend         | **Node.js 22 + NestJS**                                                                                                               |
| Base de données | **MongoDB Atlas** (région Paris), Mongoose                                                                                            |
| Hébergement API | **Scaleway Serverless Containers** (France) ; l'API est livrée en image Docker                                                        |
| Auth            | JWT (access token court + refresh token), mots de passe hashés (argon2)                                                               |
| Validation      | DTO NestJS + class-validator                                                                                                          |
| Types partagés  | Package `@telos/shared` (`packages/shared`)                                                                                           |
| Tests           | Jest (shared, services front), Vitest + SWC (API : NestJS 12 est en ESM), e2e sur MongoDB en mémoire                                  |
| CI              | GitHub Actions : lint, typecheck, tests à chaque PR                                                                                   |

### Organisation du repo (npm workspaces)

```
telos/
├── apps/
│   ├── mobile/        # Ionic + Angular + Capacitor (lot 4)
│   └── api/           # NestJS (lot 2)
├── packages/
│   └── shared/        # types, enums, limites, utilitaires de périodes
├── docs/
│   └── design.md      # DA, tokens, compagnons
├── CLAUDE.md
└── package.json
```

Commandes à la racine : `npm run lint`, `npm run typecheck`, `npm test`, `npm run format`.

---

## 4. Modèle de données

```ts
User {
  _id, email (unique, lowercase), passwordHash, name?
  companion: 'grain' | 'tico' | 'nuee' | 'lumi'
  theme: 'system' | 'light' | 'dark'
  reminders: { dayAt: 'HH:mm' | null, eveningAt: 'HH:mm' | null, monthEnabled: boolean }
  timezone            // ex. 'Europe/Paris'
  plan: 'free' | 'premium'   // posé à la main tant qu'il n'y a pas d'achat intégré
  createdAt, updatedAt
}

Goal {
  _id, userId (index), title (≤ 120), description? (≤ 500)
  horizon: 'year' | 'month' | 'day'
  periodKey           // 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD'
  parentId?           // objectif de l'horizon supérieur
  done, doneAt?, essential (défaut false), order, createdAt, updatedAt
}

DayEntry {
  _id, userId, date ('YYYY-MM-DD'), mood (1 à 5), note? (≤ 280)
  source: 'manual' | 'voice', createdAt, updatedAt
}

MonthReview {
  _id, userId, month ('YYYY-MM'), plus: string[], minus: string[], createdAt, updatedAt
}
```

Index : `Goal { userId, horizon, periodKey }`, `DayEntry { userId, date }` unique, `MonthReview { userId, month }` unique.

Les dates sont calculées dans le **fuseau de l'utilisateur, côté client** : le client envoie les `periodKey`, le serveur ne calcule pas « aujourd'hui ». Les utilitaires sont dans `@telos/shared`.

---

## 5. API REST

```
POST   /auth/register | /auth/login | /auth/refresh | /auth/logout
POST   /auth/password/forgot { email }  → 204    POST /auth/password/reset { email, code, password }  # code 6 chiffres, 15 min, 5 essais
POST   /auth/social   { provider: 'google'|'apple', idToken, ...profil }  # V2, voir docs/connexion-sociale.md
GET    /me    PATCH /me    DELETE /me      # DELETE supprime aussi goals, days, reviews
GET    /me/export                          # tout le compte en JSON (RGPD)
GET    /legal/cgu | /legal/confidentialite # pages HTML publiques (stores)

GET    /goals?horizon=day&periodKey=2027-01-15   (ou ?parentId=…)
POST   /goals    PATCH /goals/:id    DELETE /goals/:id
GET    /progress?horizon=month&periodKey=2027-01  # { total, done, percent }
GET    /goals/daily?from=2026-01-01&to=2026-12-31 # [{ date, total, done }] objectifs du jour par date (corrélations, wrap)

GET    /days?from=2026-01-01&to=2026-12-31
PUT    /days/:date
GET    /reviews/:month    PUT /reviews/:month
PUT    /devices { token, platform }    DELETE /devices/:token   # push (V2)
POST   /push/tick { secret }               # CRON Scaleway toutes les 15 min, voir docs/notifications-push.md
GET    /voice/status → { enabled, premium, remainingToday }    POST /voice/evening (multipart audio + date)  # premium, 3/jour (403, 429), voir docs/saisie-vocale.md
GET    /wrap/:year                         # { year, goals, days, reviews } de l'année, pour le wrap (calculé dans l'app)
```

Comportements précis :

- Un objectif se rattache à un parent de l'horizon supérieur **et** de la période parente (jour → même mois, mois → même année). Sinon : 400.
- Au-delà de 20 objectifs pour un jour : 422.
- Reporter un objectif (`PATCH periodKey`) le détache de son parent s'il change de période parente.
- Supprimer un objectif détache ses sous-objectifs, sans les supprimer.
- `GET /reviews/:month` renvoie 404 tant que le bilan n'existe pas : l'app le préremplit.
- `GET /days` : plage de 366 jours au plus.

Règles : toutes les routes hors `/auth` sont protégées par JWT ; un utilisateur ne lit et ne modifie que **ses** données (vérifier `userId` à chaque requête) ; format d'erreur uniforme `{ statusCode, message, error }`.

---

## 6. Écrans mobiles (V1)

Onglets en bas : **Aujourd'hui, Mois, Année, Profil**. Écrans : connexion, onboarding (5 étapes), Aujourd'hui (+ état vide du premier jour), saisie du soir (bottom sheet), création / édition d'objectif (bottom sheet), Mois, Bilan du mois, Année, Année en humeurs, Profil. Voir les maquettes.

---

## 7. Conventions de travail

- **TypeScript strict** partout, pas de `any` sans justification.
- **Planifier avant de coder** : pour chaque fonctionnalité, plan court (fichiers touchés, étapes), puis implémentation.
- **Un lot = une pull request** que Vincent relit et fusionne avant le lot suivant. Commits clairs, en français.
- Front : composants standalone (Ionic 9 : importer depuis `@ionic/angular`), signals pour l'état, services pour les appels API, intercepteur HTTP pour le JWT et le refresh (un seul refresh à la fois : le jeton est à usage unique). Jeton d'accès en mémoire, refresh token dans le Keychain / Keystore.
- Back : un module NestJS par domaine (`auth`, `users`, `goals`, `days`, `reviews`), config par variables d'environnement (`.env` jamais commité, `.env.example` fourni).
- Couleurs, typos, espacements : **variables CSS du thème Ionic** (jeu clair + jeu sombre), jamais de couleur en dur dans un composant.
- Textes de l'interface en **français**, centralisés (et un fichier de textes par compagnon) pour une traduction future.
- Accessibilité : contraste ≥ 4,5:1 pour le texte, cibles tactiles ≥ 44 px, jamais d'information portée par la couleur seule.
- Pas de dépendance ajoutée sans raison claire.

### Lots de développement

1. **Socle** : monorepo, lint, Prettier, `@telos/shared`, CI.
2. **API : comptes** : auth complète, `/me`, tests.
3. **API : données** : objectifs (avec parent), progression, humeurs, bilans, tests.
4. **Mobile : squelette** : Ionic + Capacitor, onglets, thèmes, polices, auth + intercepteur.
5. **Compagnons et onboarding** : composant `<telos-companion>`, textes, onboarding.
6. **Objectifs** : Aujourd'hui, Mois, Année, création / édition, liens, saisie du soir.
7. **Humeurs et bilan** : grille de l'année, détail d'un jour, bilan prérempli.
8. **Rappels, profil et sortie** : notifications locales, profil, builds iOS / Android, déploiement Scaleway, test interne.

---

## 8. À prévoir

Déploiement : [`docs/deploiement.md`](docs/deploiement.md). Sortie sur les stores : [`docs/sortie.md`](docs/sortie.md).

- Compte **Apple Developer** (99 $/an) et **Google Play Console** (25 $) avant le lot 8.
- Builds iOS : un Mac avec Xcode, ou un service de build cloud (runners macOS GitHub Actions, Codemagic, Appflow).
- Contenu de l'offre freemium.
