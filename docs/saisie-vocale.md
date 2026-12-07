# Saisie vocale du soir

Dans la feuille « Ma soirée », le bouton **Raconte ta soirée** enregistre un récit libre (3 min au plus). Le serveur le transcrit, puis un modèle de langue en tire une **proposition** :

- l'humeur (1 à 5) ;
- une note courte ;
- les objectifs du jour faits ;
- les objectifs pour demain.

L'app remplit le formulaire avec cette proposition. L'utilisateur vérifie, corrige, puis enregistre : rien n'est enregistré sans lui, sauf les objectifs cochés et ceux créés pour demain, qu'il peut décocher ou supprimer. La saisie est enregistrée avec `source: 'voice'`.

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
- Limites : 10 Mo et 10 récits par minute.
- À mentionner dans la politique de confidentialité (stores) : l'audio est envoyé à Scaleway (France) pour transcription.

## À faire par Vincent

1. Console Scaleway → **Generative APIs** : activer le service sur le projet `telos`.
2. IAM : créer une clé d'API (application `telos-api`, droit `GenerativeApisModelAccess`), puis mettre la clé secrète dans le secret `VOICE_API_KEY` du conteneur.
3. Permissions du micro, une fois les projets natifs créés (`npx cap add ios` / `android`) :
   - iOS, `Info.plist` : `NSMicrophoneUsageDescription` = « Telos écoute ton récit du soir pour remplir ta saisie à ta place. »
   - Android, `AndroidManifest.xml` : `<uses-permission android:name="android.permission.RECORD_AUDIO" />` et `MODIFY_AUDIO_SETTINGS`.

Tant que `VOICE_API_KEY` est vide, `GET /voice/status` renvoie `{ enabled: false }` et le bouton n'apparaît pas.

## Coût indicatif

Selon la grille de Scaleway (à vérifier sur https://www.scaleway.com/en/pricing/model-as-a-service) :

- Whisper est facturé à la minute d'audio ;
- l'extraction coûte quelques centaines de jetons par soirée.

Pour un usage personnel, c'est de l'ordre de quelques centimes par mois.
