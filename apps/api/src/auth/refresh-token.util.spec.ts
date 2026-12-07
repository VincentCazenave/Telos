import { describe, expect, it } from 'vitest';
import {
  formatRefreshToken,
  hashSecret,
  newRefreshSecret,
  parseRefreshToken,
  secretMatches,
} from './refresh-token.util.js';

const ID = '65a1b2c3d4e5f60718293a4b';

describe('jetons de rafraîchissement', () => {
  it('génère des secrets différents de 43 caractères base64url', () => {
    const a = newRefreshSecret();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newRefreshSecret()).not.toBe(a);
  });

  it('format puis lecture rendent l’id et le secret', () => {
    const secret = newRefreshSecret();
    expect(parseRefreshToken(formatRefreshToken(ID, secret))).toEqual({ id: ID, secret });
  });

  it.each([
    '',
    'abc',
    `${ID}`,
    `${ID}.court`,
    `XYZ.${'a'.repeat(43)}`,
    `${ID}.${'a'.repeat(43)}.x`,
  ])('refuse un jeton mal formé : %s', (token) => {
    expect(parseRefreshToken(token)).toBeNull();
  });

  it('vérifie le secret contre son empreinte', () => {
    const secret = newRefreshSecret();
    const hash = hashSecret(secret);
    expect(hash).not.toContain(secret);
    expect(secretMatches(secret, hash)).toBe(true);
    expect(secretMatches(newRefreshSecret(), hash)).toBe(false);
    expect(secretMatches(secret, 'abcd')).toBe(false);
  });
});
