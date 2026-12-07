# Image de l'API Telos pour Scaleway Serverless Containers.
# À construire depuis la racine du dépôt :
#   docker build -f apps/api/Dockerfile -t telos-api .

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
# Manifeste seul : npm ci vérifie tous les espaces de travail du lockfile.
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --workspace=@telos/shared --workspace=@telos/api --include-workspace-root
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build --workspace=@telos/shared && npm run build --workspace=@telos/api

FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --omit=dev --workspace=@telos/shared --workspace=@telos/api && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
WORKDIR /app/apps/api
# Scaleway fournit PORT ; 8080 par défaut.
ENV PORT=8080
EXPOSE 8080
CMD ["node", "dist/main.js"]
