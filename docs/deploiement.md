# Déploiement de l'API

L'API tourne sur **Scaleway Serverless Containers** (région Paris) et utilise **MongoDB Atlas** (région Paris). Le déploiement se lance à la main depuis GitHub, une fois les comptes créés.

## 1. MongoDB Atlas

1. Créer un compte sur https://www.mongodb.com/atlas et un cluster **M0 (gratuit)**, fournisseur AWS ou GCP, région **Paris** (`eu-west-3` / `europe-west9`).
2. **Database Access** : créer un utilisateur `telos-api` avec un mot de passe long, rôle « Read and write to any database ».
3. **Network Access** : autoriser `0.0.0.0/0`. Les conteneurs Scaleway n'ont pas d'IP fixe ; l'accès reste protégé par l'utilisateur et le mot de passe.
4. Copier l'URI de connexion (`mongodb+srv://telos-api:<mot de passe>@…/telos?retryWrites=true&w=majority`).

## 2. Scaleway

1. Créer un compte sur https://console.scaleway.com et un projet `telos`.
2. **Container Registry** : créer un espace de noms `telos` en `fr-par` (privé).
3. **Serverless Containers** : créer un espace de noms `telos`, puis un conteneur `telos-api` :
   - image : `rg.fr-par.scw.cloud/telos/telos-api:latest` (le premier déploiement GitHub l'envoie ; on peut créer le conteneur juste après) ;
   - port **8080**, mémoire 256 Mo, min 0 / max 2 instances (0 = pas de coût quand personne ne s'en sert, premier appel un peu plus lent) ;
   - **variables d'environnement** : `NODE_ENV=production`, `CORS_ORIGINS=capacitor://localhost,ionic://localhost,https://localhost` ;
   - **secrets** : `MONGODB_URI` (étape 1), `JWT_ACCESS_SECRET` (`openssl rand -base64 48`) ;
   - sonde de santé HTTP sur `/health`.
4. **IAM** : créer une clé d'API pour une application `github-deploy` avec les droits `ContainerRegistryFullAccess` et `ContainersFullAccess` sur le projet.

## 3. GitHub

Dans le dépôt, **Settings → Secrets and variables → Actions**, ajouter :

| Secret                   | Valeur                               |
| ------------------------ | ------------------------------------ |
| `SCW_ACCESS_KEY`         | clé d'accès de l'étape 2.4           |
| `SCW_SECRET_KEY`         | clé secrète de l'étape 2.4           |
| `SCW_DEFAULT_PROJECT_ID` | identifiant du projet Scaleway       |
| `SCW_REGISTRY_NAMESPACE` | `telos`                              |
| `SCW_CONTAINER_ID`       | identifiant du conteneur `telos-api` |

Puis **Actions → Déployer l'API → Run workflow**. L'image est construite, envoyée au registre et déployée. L'URL publique du conteneur (`https://telos…functions.fnc.fr-par.scw.cloud`) se lit dans la console Scaleway ; `GET /health` doit répondre `{"status":"ok"}`.

## 4. Brancher l'app

Mettre l'URL de l'API dans `apps/mobile/src/environments/environment.ts` (`apiUrl`). Un nom de domaine (ex. `api.telos.app`) peut être ajouté plus tard dans Scaleway sans changer le code serveur.

## 5. Emails (mot de passe oublié)

Le code de réinitialisation part par **Scaleway Transactional Email** (France). Sans cette configuration, la demande répond normalement mais aucun email n'est envoyé (en développement, l'email s'affiche dans la console de l'API).

1. Il faut un **nom de domaine** (ex. `telos.app`). Dans la console Scaleway, **Transactional Email → Ajouter un domaine**, puis ajouter chez le registraire les enregistrements DNS indiqués (SPF, DKIM, MX, DMARC conseillé). Attendre que le domaine passe en « vérifié ».
2. **IAM** : créer une clé d'API pour une application `telos-mail` avec le droit `TransactionalEmailEmailApiCreate` (ou `TransactionalEmailFullAccess`) sur le projet.
3. Sur le conteneur `telos-api` : secret `SCW_TEM_SECRET_KEY` (clé secrète de l'étape 2), variables `SCW_TEM_PROJECT_ID` (identifiant du projet) et `MAIL_FROM` (ex. `bonjour@telos.app`, sur le domaine vérifié).

Fonctionnement : `POST /auth/password/forgot { email }` envoie un code à 6 chiffres valable 15 minutes (réponse 204 même si le compte n'existe pas). `POST /auth/password/reset { email, code, password }` change le mot de passe, ferme toutes les sessions ouvertes et renvoie une nouvelle session. 5 mauvais codes annulent la demande.

## 6. Options V2

- Connexion Google / Apple : [`connexion-sociale.md`](connexion-sociale.md).
- Saisie vocale (Scaleway Generative APIs) : [`saisie-vocale.md`](saisie-vocale.md).
- Notifications push et déclencheur CRON `/push/tick` : [`notifications-push.md`](notifications-push.md).

## Coût attendu

Pour la phase de test : Atlas M0 gratuit ; Serverless Containers facturés à l'usage, avec un palier gratuit mensuel qui couvre un usage personnel ; registre à quelques centimes par mois.
