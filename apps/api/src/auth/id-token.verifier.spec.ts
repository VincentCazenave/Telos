import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { AuthProvider } from '@telos/shared';
import { createLocalJWKSet, exportJWK, generateKeyPair, type JWTVerifyGetKey, SignJWT } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Env } from '../config/env.js';
import { IdTokenVerifier } from './id-token.verifier.js';

let privateKey: CryptoKey;
let jwks: JWTVerifyGetKey;

class LocalVerifier extends IdTokenVerifier {
  protected override keys(): JWTVerifyGetKey {
    return jwks;
  }
}

const config = (google: string[], apple: string[]) =>
  ({
    get: (key: keyof Env) => (key === 'GOOGLE_CLIENT_IDS' ? google : apple),
  }) as unknown as ConfigService<Env, true>;

const verifier = new LocalVerifier(config(['web-client'], ['fr.telos.app']));

function token(claims: Record<string, unknown>, iss: string, aud: string, exp = '5m') {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(iss)
    .setAudience(aud)
    .setSubject('sub-123')
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(privateKey);
}

beforeAll(async () => {
  const pair = await generateKeyPair('RS256');
  privateKey = pair.privateKey;
  jwks = createLocalJWKSet({
    keys: [{ ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' }],
  });
});

describe('IdTokenVerifier', () => {
  it('accepte un jeton Google valide', async () => {
    const t = await token(
      { email: 'Ana@Exemple.fr', email_verified: true },
      'https://accounts.google.com',
      'web-client',
    );
    await expect(verifier.verify('google', t)).resolves.toEqual({
      provider: 'google',
      subject: 'sub-123',
      email: 'ana@exemple.fr',
    });
  });

  it('accepte email_verified en chaîne chez Apple', async () => {
    const t = await token(
      { email: 'x@privaterelay.appleid.com', email_verified: 'true' },
      'https://appleid.apple.com',
      'fr.telos.app',
    );
    await expect(verifier.verify('apple', t)).resolves.toMatchObject({ provider: 'apple' });
  });

  it.each<[string, AuthProvider, () => Promise<string>]>([
    [
      'mauvaise audience',
      'google',
      () =>
        token({ email: 'a@b.fr', email_verified: true }, 'https://accounts.google.com', 'autre'),
    ],
    [
      'mauvais émetteur',
      'google',
      () =>
        token({ email: 'a@b.fr', email_verified: true }, 'https://appleid.apple.com', 'web-client'),
    ],
    [
      'expiré',
      'google',
      () =>
        token(
          { email: 'a@b.fr', email_verified: true },
          'https://accounts.google.com',
          'web-client',
          '-5m',
        ),
    ],
    [
      'email non vérifié',
      'google',
      () =>
        token(
          { email: 'a@b.fr', email_verified: false },
          'https://accounts.google.com',
          'web-client',
        ),
    ],
    ['sans email', 'apple', () => token({}, 'https://appleid.apple.com', 'fr.telos.app')],
  ])('refuse un jeton : %s', async (_name, provider, make) => {
    await expect(verifier.verify(provider, await make())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refuse un jeton malformé', async () => {
    await expect(verifier.verify('google', 'pas.un.jeton')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('répond 503 quand le fournisseur n’est pas configuré', async () => {
    const off = new LocalVerifier(config([], []));
    await expect(off.verify('apple', 'x')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
