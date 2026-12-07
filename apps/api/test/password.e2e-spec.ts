import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mailer, type Mail } from '../src/mail/mailer.js';
import { createTestApp, signUp, type TestContext } from './app.js';

let ctx: TestContext;
let sent: Mail[] = [];

beforeAll(async () => {
  ctx = await createTestApp();
  vi.spyOn(ctx.app.get(Mailer), 'send').mockImplementation((mail: Mail) => {
    sent.push(mail);
    return Promise.resolve(true);
  });
});

beforeEach(() => {
  sent = [];
});

afterAll(async () => {
  await ctx.close();
});

const codeOf = (mail: Mail): string => /(\d{6})/.exec(mail.subject)?.[1] ?? '';

describe('mot de passe oublié', () => {
  it('répond 204 sans email pour un compte inconnu', async () => {
    await ctx
      .http()
      .post('/auth/password/forgot')
      .send({ email: 'personne@exemple.fr' })
      .expect(204);
    expect(sent).toHaveLength(0);
  });

  it('envoie un code, change le mot de passe et révoque les sessions', async () => {
    const account = await signUp(ctx);
    await ctx
      .http()
      .post('/auth/password/forgot')
      .send({ email: account.email.toUpperCase() })
      .expect(204);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe(account.email);
    const code = codeOf(sent[0] as Mail);
    expect(code).toMatch(/^\d{6}$/);

    const res = await ctx
      .http()
      .post('/auth/password/reset')
      .send({ email: account.email, code, password: 'nouveaumotdepasse' })
      .expect(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user.email).toBe(account.email);

    // Ancien refresh token révoqué, ancien mot de passe refusé, nouveau accepté.
    await ctx.http().post('/auth/refresh').send({ refreshToken: account.refreshToken }).expect(401);
    await ctx
      .http()
      .post('/auth/login')
      .send({ email: account.email, password: 'motdepasse' })
      .expect(401);
    await ctx
      .http()
      .post('/auth/login')
      .send({ email: account.email, password: 'nouveaumotdepasse' })
      .expect(200);

    // Le code ne sert qu'une fois.
    await ctx
      .http()
      .post('/auth/password/reset')
      .send({ email: account.email, code, password: 'encoreunautre' })
      .expect(400);
  });

  it('invalide la demande après 5 mauvais codes', async () => {
    const account = await signUp(ctx);
    await ctx.http().post('/auth/password/forgot').send({ email: account.email }).expect(204);
    const code = codeOf(sent[0] as Mail);
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i += 1) {
      await ctx
        .http()
        .post('/auth/password/reset')
        .send({ email: account.email, code: wrong, password: 'nouveaumotdepasse' })
        .expect(400);
    }
    await ctx
      .http()
      .post('/auth/password/reset')
      .send({ email: account.email, code, password: 'nouveaumotdepasse' })
      .expect(400);
  });

  it('valide le format du code', async () => {
    await ctx
      .http()
      .post('/auth/password/reset')
      .send({ email: 'a@exemple.fr', code: '12ab', password: 'nouveaumotdepasse' })
      .expect(400);
  });
});
