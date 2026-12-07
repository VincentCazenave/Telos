import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthProvider } from '@telos/shared';
import { createRemoteJWKSet, type JWTPayload, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { Env } from '../config/env.js';

/** Identité vérifiée, extraite du jeton d'identité Google ou Apple. */
export interface SocialIdentity {
  provider: AuthProvider;
  /** Identifiant stable chez le fournisseur (claim `sub`). */
  subject: string;
  /** Email vérifié par le fournisseur, en minuscules. */
  email: string;
}

interface ProviderConfig {
  issuers: string[];
  jwks: string;
  audiences: (env: ConfigService<Env, true>) => string[];
}

const PROVIDERS: Record<AuthProvider, ProviderConfig> = {
  google: {
    issuers: ['https://accounts.google.com', 'accounts.google.com'],
    jwks: 'https://www.googleapis.com/oauth2/v3/certs',
    audiences: (c) => c.get('GOOGLE_CLIENT_IDS', { infer: true }),
  },
  apple: {
    issuers: ['https://appleid.apple.com'],
    jwks: 'https://appleid.apple.com/auth/keys',
    audiences: (c) => c.get('APPLE_CLIENT_IDS', { infer: true }),
  },
};

export const INVALID_ID_TOKEN = 'Connexion refusée par le fournisseur, réessaie';
export const UNVERIFIED_EMAIL = 'Ton email n’est pas vérifié chez ce fournisseur';
export const PROVIDER_DISABLED = 'Cette méthode de connexion n’est pas encore disponible';

/** Apple envoie parfois `email_verified` en chaîne « true ». */
const isTrue = (v: unknown): boolean => v === true || v === 'true';

/**
 * Vérifie la signature, l'émetteur, l'audience et l'expiration d'un jeton
 * d'identité (OpenID Connect) avec les clés publiques du fournisseur.
 */
@Injectable()
export class IdTokenVerifier {
  private readonly keySets = new Map<AuthProvider, JWTVerifyGetKey>();

  constructor(private readonly config: ConfigService<Env, true>) {}

  /** Remplaçable dans les tests par un jeu de clés local. */
  protected keys(provider: AuthProvider): JWTVerifyGetKey {
    let keys = this.keySets.get(provider);
    if (!keys) {
      keys = createRemoteJWKSet(new URL(PROVIDERS[provider].jwks));
      this.keySets.set(provider, keys);
    }
    return keys;
  }

  async verify(provider: AuthProvider, idToken: string): Promise<SocialIdentity> {
    const p = PROVIDERS[provider];
    const audience = p.audiences(this.config);
    if (audience.length === 0) throw new ServiceUnavailableException(PROVIDER_DISABLED);
    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(idToken, this.keys(provider), {
        issuer: p.issuers,
        audience,
        clockTolerance: 30,
      }));
    } catch {
      throw new UnauthorizedException(INVALID_ID_TOKEN);
    }
    const email = typeof payload['email'] === 'string' ? payload['email'].toLowerCase() : null;
    if (!payload.sub || !email) throw new UnauthorizedException(INVALID_ID_TOKEN);
    if (!isTrue(payload['email_verified'])) throw new UnauthorizedException(UNVERIFIED_EMAIL);
    return { provider, subject: payload.sub, email };
  }
}
