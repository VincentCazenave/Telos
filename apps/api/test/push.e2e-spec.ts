import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PushSender } from '../src/push/push-sender.js';
import { PushService } from '../src/push/push.service.js';
import { type Account, createTestApp, signUp, type TestContext } from './app.js';

let ctx: TestContext;
let ana: Account;
const send = vi.fn();

beforeAll(async () => {
  ctx = await createTestApp();
  vi.spyOn(ctx.app.get(PushSender), 'send').mockImplementation(send);
  ana = await signUp(ctx, { companion: 'tico', timezone: 'Europe/Paris' });
});

afterAll(async () => {
  await ctx.close();
});

const auth = (a: Account): [string, string] => ['Authorization', `Bearer ${a.accessToken}`];

describe('appareils', () => {
  it('inscrit, déplace et retire un jeton', async () => {
    const bob = await signUp(ctx);
    await ctx
      .http()
      .put('/devices')
      .set(...auth(bob))
      .send({ token: 'tok-1', platform: 'ios' })
      .expect(204);
    // Le même téléphone se connecte avec un autre compte : le jeton change de main.
    await ctx
      .http()
      .put('/devices')
      .set(...auth(ana))
      .send({ token: 'tok-1', platform: 'ios' })
      .expect(204);
    await ctx
      .http()
      .delete('/devices/tok-1')
      .set(...auth(bob))
      .expect(204);
    await ctx
      .http()
      .put('/devices')
      .set(...auth(ana))
      .send({ token: 'a b', platform: 'ios' })
      .expect(400);
    await ctx.http().put('/devices').send({ token: 'tok-2', platform: 'ios' }).expect(401);
  });
});

describe('tâche push', () => {
  it('protège la route par un secret', async () => {
    // Pas de vrai passage ici : l'heure réelle ne doit pas influencer les tests suivants.
    const tick = vi
      .spyOn(ctx.app.get(PushService), 'tick')
      .mockResolvedValue({ users: 0, sent: 0, skipped: 0, removedDevices: 0 });
    await ctx.http().post('/push/tick').send({ secret: 'faux' }).expect(401);
    await ctx.http().post('/push/tick').send({ secret: 'secret-cron-de-test' }).expect(200);
    expect(tick).toHaveBeenCalledTimes(1);
    tick.mockRestore();
  });

  it('envoie le rappel du soir une fois, et pas si la soirée est notée', async () => {
    send.mockReset().mockResolvedValue('sent');
    const push = ctx.app.get(PushService);
    // 21 h 10 à Paris le 7 décembre 2026.
    const evening = new Date('2026-12-07T20:10:00Z');
    await push.tick(evening);
    expect(send).toHaveBeenCalledWith('ios', 'tok-1', {
      title: 'Tico',
      body: expect.stringContaining('Debrief'),
      route: '/tabs/aujourdhui',
    });
    send.mockClear();
    await push.tick(new Date('2026-12-07T20:25:00Z'));
    expect(send).not.toHaveBeenCalled();

    await ctx
      .http()
      .put('/days/2026-12-08')
      .set(...auth(ana))
      .send({ mood: 4 })
      .expect(200);
    await push.tick(new Date('2026-12-08T20:10:00Z'));
    expect(send).not.toHaveBeenCalled();
  });

  it('retire un appareil dont le jeton n’est plus valide', async () => {
    send.mockReset().mockResolvedValue('gone');
    const report = await ctx.app.get(PushService).tick(new Date('2026-12-09T20:10:00Z'));
    expect(report.removedDevices).toBe(1);
    send.mockClear();
    await ctx.app.get(PushService).tick(new Date('2026-12-10T20:10:00Z'));
    expect(send).not.toHaveBeenCalled();
  });
});
