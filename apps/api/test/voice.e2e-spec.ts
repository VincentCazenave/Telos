import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { VoiceClient } from '../src/voice/voice.client.js';
import { type Account, createTestApp, signUp, type TestContext } from './app.js';

let ctx: TestContext;
let ana: Account;
let bob: Account;

beforeAll(async () => {
  ctx = await createTestApp();
  ana = await signUp(ctx);
  bob = await signUp(ctx);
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
      .expect(200, { enabled: false });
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
    vi.restoreAllMocks();
  });
});
