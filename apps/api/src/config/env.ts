/** Variables d'environnement de l'API, validées au démarrage. */
export interface Env {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  MONGODB_URI: string;
  JWT_ACCESS_SECRET: string;
  /** Durée de vie du jeton d'accès, en secondes. */
  JWT_ACCESS_TTL: number;
  /** Durée de vie du jeton de rafraîchissement, en jours. */
  REFRESH_TOKEN_TTL_DAYS: number;
  /** Origines autorisées (CORS), séparées par des virgules. */
  CORS_ORIGINS: string[];
  /** Requêtes autorisées par minute et par IP sur /auth (connexion, inscription). */
  AUTH_RATE_LIMIT: number;
  /** Client IDs Google acceptés comme audience du jeton (web, iOS, Android). Vide : connexion Google désactivée. */
  GOOGLE_CLIENT_IDS: string[];
  /** Identifiants Apple acceptés (bundle iOS, Services ID web). Vide : Sign in with Apple désactivé. */
  APPLE_CLIENT_IDS: string[];
  /** Compte de service Firebase (JSON encodé en base64) pour le push Android. Vide : désactivé. */
  FCM_SERVICE_ACCOUNT: string;
  /** Clé APNs .p8 encodée en base64, son identifiant et l'identifiant d'équipe Apple. */
  APNS_KEY: string;
  APNS_KEY_ID: string;
  APNS_TEAM_ID: string;
  APNS_BUNDLE_ID: string;
  /** true : serveur APNs de production ; false : sandbox (builds Xcode de dev). */
  APNS_PRODUCTION: boolean;
  /** Secret attendu par POST /push/tick (déclencheur CRON Scaleway). Vide : route désactivée. */
  PUSH_CRON_SECRET: string;
  /** Saisie vocale : clé d'API d'un service compatible OpenAI (Scaleway Generative APIs). Vide : désactivée. */
  VOICE_API_KEY: string;
  VOICE_API_BASE: string;
  VOICE_TRANSCRIBE_MODEL: string;
  VOICE_CHAT_MODEL: string;
  /** Emails (mot de passe oublié) : Scaleway Transactional Email. Vide : pas d'envoi (affichés en console en dev). */
  SCW_TEM_SECRET_KEY: string;
  SCW_TEM_PROJECT_ID: string;
  /** Adresse d'expédition, sur un domaine vérifié dans Scaleway (ex. bonjour@telos.app). */
  MAIL_FROM: string;
}

const str = (raw: unknown): string => (typeof raw === 'string' ? raw.trim() : '');

const list = (raw: unknown): string[] =>
  typeof raw === 'string'
    ? raw
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

const DEFAULT_CORS = [
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost',
  'http://localhost:8100',
];

function int(raw: unknown, name: string, fallback: number): number {
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} doit être un entier positif (reçu « ${String(raw)} »)`);
  }
  return value;
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const nodeEnv = (raw.NODE_ENV ?? 'development') as Env['NODE_ENV'];
  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error(`NODE_ENV invalide : « ${String(nodeEnv)} »`);
  }
  const mongo = raw.MONGODB_URI;
  if (typeof mongo !== 'string' || !/^mongodb(\+srv)?:\/\//.test(mongo)) {
    throw new Error('MONGODB_URI manquant ou invalide (mongodb:// ou mongodb+srv://)');
  }
  const secret = raw.JWT_ACCESS_SECRET;
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET doit faire au moins 32 caractères');
  }
  const cors =
    typeof raw.CORS_ORIGINS === 'string' && raw.CORS_ORIGINS.trim() !== ''
      ? raw.CORS_ORIGINS.split(',')
          .map((o) => o.trim())
          .filter(Boolean)
      : DEFAULT_CORS;
  return {
    NODE_ENV: nodeEnv,
    PORT: int(raw.PORT, 'PORT', 3000),
    MONGODB_URI: mongo,
    JWT_ACCESS_SECRET: secret,
    JWT_ACCESS_TTL: int(raw.JWT_ACCESS_TTL, 'JWT_ACCESS_TTL', 900),
    REFRESH_TOKEN_TTL_DAYS: int(raw.REFRESH_TOKEN_TTL_DAYS, 'REFRESH_TOKEN_TTL_DAYS', 30),
    CORS_ORIGINS: cors,
    AUTH_RATE_LIMIT: int(raw.AUTH_RATE_LIMIT, 'AUTH_RATE_LIMIT', 10),
    GOOGLE_CLIENT_IDS: list(raw.GOOGLE_CLIENT_IDS),
    APPLE_CLIENT_IDS: list(raw.APPLE_CLIENT_IDS),
    FCM_SERVICE_ACCOUNT: str(raw.FCM_SERVICE_ACCOUNT),
    APNS_KEY: str(raw.APNS_KEY),
    APNS_KEY_ID: str(raw.APNS_KEY_ID),
    APNS_TEAM_ID: str(raw.APNS_TEAM_ID),
    APNS_BUNDLE_ID: str(raw.APNS_BUNDLE_ID) || 'fr.telos.app',
    APNS_PRODUCTION: str(raw.APNS_PRODUCTION) === 'true',
    PUSH_CRON_SECRET: str(raw.PUSH_CRON_SECRET),
    VOICE_API_KEY: str(raw.VOICE_API_KEY),
    VOICE_API_BASE: (str(raw.VOICE_API_BASE) || 'https://api.scaleway.ai/v1').replace(/\/$/, ''),
    VOICE_TRANSCRIBE_MODEL: str(raw.VOICE_TRANSCRIBE_MODEL) || 'whisper-large-v3',
    VOICE_CHAT_MODEL: str(raw.VOICE_CHAT_MODEL) || 'mistral-small-3.2-24b-instruct-2506',
    SCW_TEM_SECRET_KEY: str(raw.SCW_TEM_SECRET_KEY),
    SCW_TEM_PROJECT_ID: str(raw.SCW_TEM_PROJECT_ID),
    MAIL_FROM: str(raw.MAIL_FROM),
  };
}
