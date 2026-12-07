# Telos

App mobile (iOS et Android) pour se fixer des objectifs sur l'année, le mois et le jour, noter son humeur chaque soir et faire le bilan du mois, accompagné d'un compagnon choisi à l'inscription.

Le brief complet (périmètre, stack, modèle de données, API, conventions) est dans [`CLAUDE.md`](CLAUDE.md), et la direction artistique dans [`docs/design.md`](docs/design.md).

## Démarrer

Prérequis : Node.js 22 (`nvm use`).

```bash
npm install
npm run lint        # ESLint
npm run typecheck   # TypeScript strict
npm test            # Jest
npm run build       # compile les packages
npm run format      # Prettier
```

## Structure

| Dossier           | Contenu                                                          | État  |
| ----------------- | ---------------------------------------------------------------- | ----- |
| `packages/shared` | Types, enums, limites, utilitaires de périodes (`@telos/shared`) | Lot 1 |
| `apps/api`        | API NestJS                                                       | Lot 2 |
| `apps/mobile`     | App Ionic + Angular + Capacitor                                  | Lot 4 |
