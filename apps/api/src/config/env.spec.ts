import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.js';

const base = {
  MONGODB_URI: 'mongodb://localhost:27017/telos',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('applique les valeurs par défaut', () => {
    const env = validateEnv(base);
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      JWT_ACCESS_TTL: 900,
      REFRESH_TOKEN_TTL_DAYS: 30,
      AUTH_RATE_LIMIT: 10,
    });
    expect(env.CORS_ORIGINS).toContain('capacitor://localhost');
  });

  it('lit les origines CORS séparées par des virgules', () => {
    const env = validateEnv({ ...base, CORS_ORIGINS: 'https://a.fr, https://b.fr' });
    expect(env.CORS_ORIGINS).toEqual(['https://a.fr', 'https://b.fr']);
  });

  it('accepte une URI mongodb+srv', () => {
    expect(
      validateEnv({ ...base, MONGODB_URI: 'mongodb+srv://u:p@c.mongodb.net/telos' }).MONGODB_URI,
    ).toMatch(/^mongodb\+srv/);
  });

  it.each([
    [{ MONGODB_URI: undefined }, /MONGODB_URI/],
    [{ MONGODB_URI: 'postgres://x' }, /MONGODB_URI/],
    [{ JWT_ACCESS_SECRET: 'court' }, /JWT_ACCESS_SECRET/],
    [{ PORT: 'abc' }, /PORT/],
    [{ JWT_ACCESS_TTL: '-5' }, /JWT_ACCESS_TTL/],
    [{ NODE_ENV: 'staging' }, /NODE_ENV/],
  ])('refuse une configuration invalide (%o)', (override, error) => {
    expect(() => validateEnv({ ...base, ...override })).toThrow(error);
  });
});
