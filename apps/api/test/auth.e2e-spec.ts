import { getConnectionToken } from '@nestjs/mongoose';
import { type Connection, Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, signUp, type TestContext } from './app.js';

let ctx: TestContext;

beforeAll(async () => {
  ctx = await createTestApp();
});

afterAll(async () => {
  await ctx.close();
});

const bearer = (token: string): [string, string] => ['Authorization', `Bearer ${token}`];

describe('santé', () => {
  it('GET /health répond sans jeton', async () => {
    await ctx.http().get('/health').expect(200, { status: 'ok' });
  });
});

describe('inscription', () => {
  it('crée le compte avec le profil de l’onboarding', async () => {
    const res = await ctx
      .http()
      .post('/auth/register')
      .send({
        email: '  Nouveau@Exemple.FR ',
        password: 'motdepasse',
        companion: 'lumi',
        theme: 'dark',
        timezone: 'Europe/Paris',
      })
      .expect(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken).toMatch(/^[a-f0-9]{24}\./);
    expect(res.body.user).toMatchObject({
      email: 'nouveau@exemple.fr',
      companion: 'lumi',
      theme: 'dark',
      reminders: { dayAt: '18:00', eveningAt: '21:00', monthEnabled: false },
    });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('refuse un email déjà utilisé (409)', async () => {
    const account = await signUp(ctx);
    const res = await ctx
      .http()
      .post('/auth/register')
      .send({ email: account.email.toUpperCase(), password: 'autremotdepasse' })
      .expect(409);
    expect(res.body).toEqual({
      statusCode: 409,
      message: 'Un compte existe déjà avec cet email',
      error: 'Conflict',
    });
  });

  it('valide les champs (400, format uniforme)', async () => {
    const res = await ctx
      .http()
      .post('/auth/register')
      .send({ email: 'pas-un-email', password: 'court', admin: true })
      .expect(400);
    expect(res.body.statusCode).toBe(400);
    expect(res.body.error).toBe('Bad Request');
    expect(res.body.message).toEqual(expect.arrayContaining([expect.stringMatching(/Email/)]));
  });
});

describe('connexion', () => {
  it('connecte avec le bon mot de passe', async () => {
    const account = await signUp(ctx);
    const res = await ctx
      .http()
      .post('/auth/login')
      .send({ email: account.email, password: 'motdepasse' })
      .expect(200);
    expect(res.body.user.id).toBe(account.id);
  });

  it('refuse un mauvais mot de passe ou un email inconnu avec le même message', async () => {
    const account = await signUp(ctx);
    const wrong = await ctx
      .http()
      .post('/auth/login')
      .send({ email: account.email, password: 'mauvaismdp' })
      .expect(401);
    const unknown = await ctx
      .http()
      .post('/auth/login')
      .send({ email: 'inconnu@exemple.fr', password: 'motdepasse' })
      .expect(401);
    expect(wrong.body.message).toBe('Email ou mot de passe incorrect');
    expect(unknown.body.message).toBe(wrong.body.message);
  });
});

describe('profil /me', () => {
  it('exige un jeton', async () => {
    const res = await ctx.http().get('/me').expect(401);
    expect(res.body).toMatchObject({ statusCode: 401, error: 'Unauthorized' });
    await ctx
      .http()
      .get('/me')
      .set(...bearer('jeton.invalide'))
      .expect(401);
  });

  it('lit et modifie le profil', async () => {
    const account = await signUp(ctx);
    await ctx
      .http()
      .get('/me')
      .set(...bearer(account.accessToken))
      .expect(200)
      .expect((res) => expect(res.body.email).toBe(account.email));

    const res = await ctx
      .http()
      .patch('/me')
      .set(...bearer(account.accessToken))
      .send({
        name: 'Vincent',
        companion: 'tico',
        reminders: { dayAt: null, eveningAt: '22:30', monthEnabled: true },
      })
      .expect(200);
    expect(res.body).toMatchObject({
      name: 'Vincent',
      companion: 'tico',
      reminders: { dayAt: null, eveningAt: '22:30', monthEnabled: true },
    });
  });

  it('refuse un profil invalide et les champs protégés', async () => {
    const account = await signUp(ctx);
    await ctx
      .http()
      .patch('/me')
      .set(...bearer(account.accessToken))
      .send({ theme: 'bleu' })
      .expect(400);
    await ctx
      .http()
      .patch('/me')
      .set(...bearer(account.accessToken))
      .send({ email: 'pirate@exemple.fr' })
      .expect(400);
  });
});

describe('rafraîchissement et déconnexion', () => {
  it('fait tourner le jeton : l’ancien ne marche plus', async () => {
    const account = await signUp(ctx);
    const res = await ctx
      .http()
      .post('/auth/refresh')
      .send({ refreshToken: account.refreshToken })
      .expect(200);
    expect(res.body.refreshToken).not.toBe(account.refreshToken);
    await ctx
      .http()
      .get('/me')
      .set(...bearer(res.body.accessToken))
      .expect(200);

    const replay = await ctx
      .http()
      .post('/auth/refresh')
      .send({ refreshToken: account.refreshToken })
      .expect(401);
    expect(replay.body.message).toBe('Session expirée, reconnecte-toi');
  });

  it('refuse un jeton falsifié', async () => {
    const account = await signUp(ctx);
    const [id] = account.refreshToken.split('.');
    await ctx
      .http()
      .post('/auth/refresh')
      .send({ refreshToken: `${id}.${'A'.repeat(43)}` })
      .expect(401);
  });

  it('la déconnexion invalide le jeton', async () => {
    const account = await signUp(ctx);
    await ctx.http().post('/auth/logout').send({ refreshToken: account.refreshToken }).expect(204);
    await ctx.http().post('/auth/refresh').send({ refreshToken: account.refreshToken }).expect(401);
  });
});

describe('suppression du compte', () => {
  it('supprime l’utilisateur et ses données', async () => {
    const account = await signUp(ctx);
    const db = ctx.app.get<Connection>(getConnectionToken());
    const userId = new Types.ObjectId(account.id);
    await db.collection('goals').insertOne({ userId, title: 'Courir un semi' });

    await ctx
      .http()
      .delete('/me')
      .set(...bearer(account.accessToken))
      .expect(204);

    await ctx
      .http()
      .get('/me')
      .set(...bearer(account.accessToken))
      .expect(404);
    await ctx.http().post('/auth/refresh').send({ refreshToken: account.refreshToken }).expect(401);
    await ctx
      .http()
      .post('/auth/login')
      .send({ email: account.email, password: 'motdepasse' })
      .expect(401);
    expect(await db.collection('goals').countDocuments({ userId })).toBe(0);
    expect(await db.collection('refresh_tokens').countDocuments({ userId })).toBe(0);
  });
});
