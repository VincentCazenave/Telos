import { getModelToken } from '@nestjs/mongoose';
import { ThrottlerGuard } from '@nestjs/throttler';
import { LIMITS, periodKeyFor } from '@telos/shared';
import type { Model } from 'mongoose';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { User } from '../src/users/user.schema.js';
import { VoiceClient } from '../src/voice/voice.client.js';
import { type Account, createTestApp, signUp, type TestContext } from './app.js';

let ctx: TestContext;
let ana: Account;
let bob: Account;
let cyd: Account;

/** Il n'y a pas encore d'achat intégré : l'offre est posée directement en base. */
async function makePremium(a: Account): Promise<void> {
  const users = ctx.app.get<Model<User>>(getModelToken(User.name));
  await users.updateOne({ _id: a.id }, { $set: { plan: 'premium' } });
}

beforeAll(async () => {
  ctx = await createTestApp();
  ana = await signUp(ctx);
  bob = await signUp(ctx);
  cyd = await signUp(ctx);
  await makePremium(ana);
  await makePremium(cyd);
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await ctx.close();
});

const auth = (a: Account): [string, string] => ['Authorization', `Bearer ${a.accessToken}`];
const audio = Buffer.from('faux-audio');

describe('saisie vocale', () => {
  it('est désactivée sans clé d’API', async () => {
    await ctx
      .http()
      .get('/voice/status')
      .set(...auth(ana))
      .expect(200, { enabled: false, premium: true, remainingToday: LIMITS.voicePerDay });
    await ctx
      .http()
      .post('/voice/evening')
      .set(...auth(ana))
      .field('date', '2027-03-04')
      .attach('audio', audio, { filename: 'soir.m4a', contentType: 'audio/mp4' })
      .expect(503);
  });

  it('transcrit, extrait et ne garde que les objectifs du jour de l’utilisateur', async () => {
    const client = ctx.app.get(VoiceClient);
    vi.spyOn(client, 'enabled', 'get').mockReturnValue(true);
    const run = await ctx
      .http()
      .post('/goals')
      .set(...auth(ana))
      .send({ title: 'Courir', horizon: 'day', periodKey: '2027-03-04' })
      .expect(201);
    const other = await ctx
      .http()
      .post('/goals')
      .set(...auth(bob))
      .send({ title: 'Secret', horizon: 'day', periodKey: '2027-03-04' })
      .expect(201);
    const transcribe = vi
      .spyOn(client, 'transcribe')
      .mockResolvedValue('J’ai couru, super journée.');
    const extract = vi.spyOn(client, 'extract').mockResolvedValue({
      mood: 5,
      note: 'Super journée, j’ai couru.',
      doneGoalIds: [run.body.id, other.body.id],
      tomorrowGoals: ['Étirements'],
    });

    const res = await ctx
      .http()
      .post('/voice/evening')
      .set(...auth(ana))
      .field('date', '2027-03-04')
      .attach('audio', audio, { filename: 'soir.m4a', contentType: 'audio/mp4' })
      .expect(200);
    expect(res.body).toEqual({
      transcript: 'J’ai couru, super journée.',
      mood: 5,
      note: 'Super journée, j’ai couru.',
      doneGoalIds: [run.body.id],
      tomorrowGoals: ['Étirements'],
    });
    expect(transcribe).toHaveBeenCalledTimes(1);
    expect(extract.mock.calls[0]?.[0]).toContain('Courir');
    expect(extract.mock.calls[0]?.[0]).not.toContain('Secret');
  });

  it('refuse sans audio, avec un mauvais format ou une mauvaise date', async () => {
    vi.spyOn(ctx.app.get(VoiceClient), 'enabled', 'get').mockReturnValue(true);
    const post = () =>
      ctx
        .http()
        .post('/voice/evening')
        .set(...auth(ana));
    await post().field('date', '2027-03-04').expect(400);
    await post()
      .field('date', '2027-03-04')
      .attach('audio', audio, { filename: 'x.txt', contentType: 'text/plain' })
      .expect(400);
    await post()
      .field('date', '2027-13-04')
      .attach('audio', audio, { filename: 'soir.m4a', contentType: 'audio/mp4' })
      .expect(400);
    await ctx.http().post('/voice/evening').expect(401);
  });

  it('est réservée à la version premium', async () => {
    vi.spyOn(ctx.app.get(VoiceClient), 'enabled', 'get').mockReturnValue(true);
    const me = await ctx
      .http()
      .get('/me')
      .set(...auth(bob))
      .expect(200);
    expect(me.body.plan).toBe('free');
    await ctx
      .http()
      .get('/voice/status')
      .set(...auth(bob))
      .expect(200, { enabled: true, premium: false, remainingToday: 0 });
    const res = await ctx
      .http()
      .post('/voice/evening')
      .set(...auth(bob))
      .field('date', '2027-03-04')
      .attach('audio', audio, { filename: 'soir.m4a', contentType: 'audio/mp4' })
      .expect(403);
    expect(res.body.message).toContain('premium');
    // L'offre ne se change pas depuis l'app.
    await ctx
      .http()
      .patch('/me')
      .set(...auth(bob))
      .send({ plan: 'premium' })
      .expect(400);
  });

  it(`limite à ${LIMITS.voicePerDay} récits par jour, sans compter les échecs`, async () => {
    // Le quota du jour est testé seul : la limite de 10 appels par minute est levée.
    vi.spyOn(ThrottlerGuard.prototype, 'canActivate').mockResolvedValue(true);
    const client = ctx.app.get(VoiceClient);
    vi.spyOn(client, 'enabled', 'get').mockReturnValue(true);
    vi.spyOn(client, 'extract').mockResolvedValue({ mood: 4 });
    const transcribe = vi.spyOn(client, 'transcribe');
    const post = () =>
      ctx
        .http()
        .post('/voice/evening')
        .set(...auth(cyd))
        .field('date', periodKeyFor('day', new Date(), 'Europe/Paris'))
        .attach('audio', audio, { filename: 'soir.m4a', contentType: 'audio/mp4' });
    const remaining = async () =>
      (
        await ctx
          .http()
          .get('/voice/status')
          .set(...auth(cyd))
          .expect(200)
      ).body.remainingToday as number;

    // Panne du service et silence : rendus.
    transcribe.mockRejectedValueOnce(new Error('panne'));
    await post().expect(500);
    transcribe.mockResolvedValueOnce('');
    await post().expect(200);
    expect(await remaining()).toBe(LIMITS.voicePerDay);

    transcribe.mockResolvedValue('Bonne journée.');
    for (let i = 0; i < LIMITS.voicePerDay; i += 1) await post().expect(200);
    expect(await remaining()).toBe(0);
    const res = await post().expect(429);
    expect(res.body.message).toContain('demain');
    // Les autres comptes ont leur propre quota.
    expect(
      (
        await ctx
          .http()
          .get('/voice/status')
          .set(...auth(ana))
          .expect(200)
      ).body.remainingToday,
    ).toBe(LIMITS.voicePerDay - 1);
  });
});
