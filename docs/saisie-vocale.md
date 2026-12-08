# Saisie vocale du soir

Dans la feuille « Ma soirée », le bouton **Raconte ta soirée** enregistre un récit libre (**2 min au plus**). Le serveur le transcrit, puis un modèle de langue en tire une **proposition** :

- l'humeur (1 à 5) ;
- une note courte ;
- les objectifs du jour faits ;
- les objectifs pour demain.

L'app remplit le formulaire avec cette proposition. L'utilisateur vérifie, corrige, puis enregistre : rien n'est enregistré sans lui, sauf les objectifs cochés et ceux créés pour demain, qu'il peut décocher ou supprimer. La saisie est enregistrée avec `source: 'voice'`.

## Version premium et limites (décidé par Vincent le 8 déc. 2026)

- La saisie vocale est **réservée à la version premium** (`User.plan = 'premium'`). En version gratuite, le bouton est affiché verrouillé (« Raconte ta soirée · Premium ») et `POST /voice/evening` répond 403.
- **2 minutes par récit** (`LIMITS.voiceMaxSeconds = 120`) : l'app affiche « 0:42 sur 2:00 » et, à 2:00, arrête et envoie l'enregistrement d'elle-même. Côté serveur, la taille reste bornée à 10 Mo.
- **3 récits par jour** (`LIMITS.voicePerDay`), comptés dans le fuseau de l'utilisateur (`User.timezone`), pas selon la date envoyée : changer la date ne contourne pas la limite. Au-delà : 429 « Tu as utilisé tes 3 récits vocaux du jour. Reviens demain ! ». Un récit dont le service échoue ou où rien n'est entendu n'est pas décompté.
- `GET /voice/status` renvoie `{ enabled, premium, remainingToday }` ; l'app affiche « Encore N récits vocaux aujourd'hui ».
- Le compteur est dans la collection `voice_usage` (`{ userId, date, count }`), purgée après 3 jours et vidée à la suppression du compte.

**Passer un compte en premium** : il n'y a pas encore d'achat intégré (il viendra avec le contenu freemium). En attendant, dans MongoDB Atlas (Data Explorer, collection `users`) :

```js
db.users.updateOne({ email: 'adresse@du.compte' }, { $set: { plan: 'premium' } });
```

L'offre ne peut pas être changée depuis l'app : `PATCH /me` refuse le champ `plan`.

## Service

Par défaut, **Scaleway Generative APIs** (hébergé à Paris), en API compatible OpenAI :

- transcription : `whisper-large-v3` (`POST /audio/transcriptions`) ;
- extraction : `mistral-small-3.2-24b-instruct-2506` (`POST /chat/completions` avec un schéma JSON imposé).

Pour passer à **Mistral** (Voxtral), il suffit de changer `VOICE_API_BASE`, `VOICE_TRANSCRIBE_MODEL` et `VOICE_CHAT_MODEL`. Le code ne change pas.

## Sécurité et vie privée

- L'audio n'est **jamais stocké** : il passe en mémoire, part au service, puis est oublié.
- Le récit est traité comme une donnée : la consigne du modèle ignore toute instruction qu'il contiendrait.
- La réponse du modèle est nettoyée côté serveur :
  - seuls les ids des objectifs de l'utilisateur, pour ce jour-là, sont gardés ;
  - l'humeur est bornée de 1 à 5 ;
  - les textes sont tronqués ;
  - les doublons sont retirés.
- Limites : 2 min et 10 Mo par récit, 3 récits par jour et par compte, 10 appels par minute.
- À mentionner dans la politique de confidentialité (stores) : l'audio est envoyé à Scaleway (France) pour transcription.

## À faire par Vincent

1. Console Scaleway → **Generative APIs** : activer le service sur le projet `telos`.
2. IAM : créer une clé d'API (application `telos-api`, droit `GenerativeApisModelAccess`), puis mettre la clé secrète dans le secret `VOICE_API_KEY` du conteneur.
3. Permissions du micro, une fois les projets natifs créés (`npx cap add ios` / `android`) :
   - iOS, `Info.plist` : `NSMicrophoneUsageDescription` = « Telos écoute ton récit du soir pour remplir ta saisie à ta place. »
   - Android, `AndroidManifest.xml` : `<uses-permission android:name="android.permission.RECORD_AUDIO" />` et `MODIFY_AUDIO_SETTINGS`.

Tant que `VOICE_API_KEY` est vide, `GET /voice/status` renvoie `{ enabled: false }` et le bouton n'apparaît pas.

## Coût indicatif

Service retenu par Vincent le 8 déc. 2026 : Scaleway Generative APIs. Selon la grille de Scaleway (à vérifier sur https://www.scaleway.com/en/pricing/model-as-a-service) :

- Whisper est facturé à la minute d'audio ;
- l'extraction coûte quelques centaines de jetons par soirée.

Pour un usage personnel, c'est de l'ordre de quelques centimes par mois. Avec 3 récits de 2 min par jour, un utilisateur premium coûte au plus 6 min de transcription par jour (environ 180 min par mois).
