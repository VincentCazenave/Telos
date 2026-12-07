# Telos

App mobile (iOS et Android) pour se fixer des objectifs sur l'année, le mois et le jour, noter son humeur chaque soir et faire le bilan du mois, accompagné d'un compagnon choisi à l'inscription.

Le brief complet (périmètre, stack, modèle de données, API, conventions) est dans [`CLAUDE.md`](CLAUDE.md), et la direction artistique dans [`docs/design.md`](docs/design.md).

## Démarrer

Prérequis : Node.js 22 (`nvm use`).

```bash
npm install
npm run build       # compile les packages (à faire avant typecheck et tests)
npm run lint        # ESLint
npm run typecheck   # TypeScript strict
npm test            # Jest (shared) et Vitest (API, e2e compris)
npm run format      # Prettier
```

## App mobile (`apps/mobile`)

```bash
npm run build -w @telos/shared
npm start -w @telos/mobile               # http://localhost:8100, API attendue sur localhost:3000
npm test -w @telos/mobile                # tests des services (Jest)
```

Ionic 9 + Angular 22 (composants standalone, signals) + Capacitor 9. Projets natifs, APK de test et publication : [`docs/sortie.md`](docs/sortie.md).

Déploiement de l'API (Scaleway + MongoDB Atlas) : [`docs/deploiement.md`](docs/deploiement.md).

## API (`apps/api`)

```bash
cp apps/api/.env.example apps/api/.env   # Windows : copy apps\api\.env.example apps\api\.env
# puis renseigner MONGODB_URI et JWT_ACCESS_SECRET (base locale : docker run -d -p 27017:27017 mongo:8)
npm run build -w @telos/shared
npm run start:dev -w @telos/api          # http://localhost:3000/health
npm run test:unit -w @telos/api          # tests unitaires
npm run test:e2e -w @telos/api           # e2e : télécharge MongoDB au premier lancement
```

Image Docker (Scaleway Serverless Containers), depuis la racine :

```bash
docker build -f apps/api/Dockerfile -t telos-api .
```

Routes :

- Lot 2 : `POST /auth/register | login | refresh | logout`, `GET | PATCH | DELETE /me`, `GET /health`.
- Lot 3 : `GET | POST /goals`, `PATCH | DELETE /goals/:id`, `GET /progress`, `GET /days`, `PUT /days/:date`, `GET | PUT /reviews/:month`.

## Structure

| Dossier           | Contenu                                                          | État  |
| ----------------- | ---------------------------------------------------------------- | ----- |
| `packages/shared` | Types, enums, limites, utilitaires de périodes (`@telos/shared`) | Lot 1 |
| `apps/api`        | API NestJS                                                       | Lot 2 |
| `apps/mobile`     | App Ionic + Angular + Capacitor                                  | Lot 4 |
