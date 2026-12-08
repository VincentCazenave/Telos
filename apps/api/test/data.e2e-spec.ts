import { getConnectionToken } from '@nestjs/mongoose';
import { type Connection, Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Account, createTestApp, signUp, type TestContext } from './app.js';

let ctx: TestContext;
let alice: Account;
let bob: Account;

beforeAll(async () => {
  ctx = await createTestApp();
  alice = await signUp(ctx);
  bob = await signUp(ctx);
});

afterAll(async () => {
  await ctx.close();
});

const as = (account: Account) => ({
  get: (url: string) => ctx.http().get(url).set('Authorization', `Bearer ${account.accessToken}`),
  post: (url: string, body: object) =>
    ctx.http().post(url).set('Authorization', `Bearer ${account.accessToken}`).send(body),
  patch: (url: string, body: object) =>
    ctx.http().patch(url).set('Authorization', `Bearer ${account.accessToken}`).send(body),
  put: (url: string, body: object) =>
    ctx.http().put(url).set('Authorization', `Bearer ${account.accessToken}`).send(body),
  delete: (url: string) =>
    ctx.http().delete(url).set('Authorization', `Bearer ${account.accessToken}`),
});

async function createGoal(
  account: Account,
  body: object,
): Promise<{ id: string; [k: string]: unknown }> {
  const res = await as(account).post('/goals', body).expect(201);
  return res.body as { id: string };
}

describe('authentification requise', () => {
  it.each([
    '/goals?horizon=day&periodKey=2027-01-15',
    '/progress?horizon=day&periodKey=2027-01-15',
    '/days?from=2027-01-01&to=2027-01-31',
    '/reviews/2027-01',
    '/goals/daily?from=2027-01-01&to=2027-01-31',
  ])('%s sans jeton → 401', async (url) => {
    await ctx.http().get(url).expect(401);
  });
});

describe('objectifs liés', () => {
  it('crée une chaîne année → mois → jour et la relit', async () => {
    const year = await createGoal(alice, {
      title: 'Courir un semi',
      horizon: 'year',
      periodKey: '2027',
    });
    const month = await createGoal(alice, {
      title: 'Courir 3 fois par semaine',
      horizon: 'month',
      periodKey: '2027-01',
      parentId: year.id,
    });
    const day = await createGoal(alice, {
      title: 'Sortie de 5 km',
      horizon: 'day',
      periodKey: '2027-01-15',
      parentId: month.id,
    });
    expect(day).toMatchObject({
      horizon: 'day',
      parentId: month.id,
      done: false,
      order: 0,
      userId: alice.id,
    });

    const children = await as(alice).get(`/goals?parentId=${year.id}`).expect(200);
    expect(children.body.map((g: { id: string }) => g.id)).toEqual([month.id]);
  });

  it('refuse un parent du mauvais horizon ou de la mauvaise période', async () => {
    const year = await createGoal(alice, {
      title: 'Lire 12 livres',
      horizon: 'year',
      periodKey: '2027',
    });
    const month = await createGoal(alice, {
      title: 'Lire 1 livre',
      horizon: 'month',
      periodKey: '2027-02',
    });
    await as(alice)
      .post('/goals', { title: 'x', horizon: 'day', periodKey: '2027-01-15', parentId: year.id })
      .expect(400);
    await as(alice)
      .post('/goals', { title: 'x', horizon: 'day', periodKey: '2027-01-15', parentId: month.id })
      .expect(400);
    await as(alice)
      .post('/goals', { title: 'x', horizon: 'year', periodKey: '2027', parentId: year.id })
      .expect(400);
  });

  it('coche, décoche, renomme et ordonne', async () => {
    const goal = await createGoal(alice, {
      title: 'Méditer',
      horizon: 'day',
      periodKey: '2027-03-01',
    });
    const done = await as(alice)
      .patch(`/goals/${goal.id}`, { done: true, title: 'Méditer 10 min' })
      .expect(200);
    expect(done.body).toMatchObject({
      done: true,
      title: 'Méditer 10 min',
      doneAt: expect.any(String),
    });
    const undone = await as(alice)
      .patch(`/goals/${goal.id}`, { done: false, order: 3 })
      .expect(200);
    expect(undone.body.done).toBe(false);
    expect(undone.body.doneAt).toBeUndefined();
    expect(undone.body.order).toBe(3);
  });

  it('reporter à un autre mois détache du parent', async () => {
    const month = await createGoal(alice, {
      title: 'Ranger',
      horizon: 'month',
      periodKey: '2027-04',
    });
    const day = await createGoal(alice, {
      title: 'Ranger le bureau',
      horizon: 'day',
      periodKey: '2027-04-29',
      parentId: month.id,
    });
    const sameMonth = await as(alice)
      .patch(`/goals/${day.id}`, { periodKey: '2027-04-30' })
      .expect(200);
    expect(sameMonth.body.parentId).toBe(month.id);
    const nextMonth = await as(alice)
      .patch(`/goals/${day.id}`, { periodKey: '2027-05-01' })
      .expect(200);
    expect(nextMonth.body.parentId).toBeUndefined();
    await as(alice).patch(`/goals/${day.id}`, { periodKey: '2027-05' }).expect(400);
  });

  it('supprimer un parent garde ses sous-objectifs, détachés', async () => {
    const month = await createGoal(alice, {
      title: 'Parent',
      horizon: 'month',
      periodKey: '2027-06',
    });
    const day = await createGoal(alice, {
      title: 'Enfant',
      horizon: 'day',
      periodKey: '2027-06-02',
      parentId: month.id,
    });
    await as(alice).delete(`/goals/${month.id}`).expect(204);
    const list = await as(alice).get('/goals?horizon=day&periodKey=2027-06-02').expect(200);
    expect(list.body).toEqual([expect.objectContaining({ id: day.id })]);
    expect(list.body[0].parentId).toBeUndefined();
  });

  it('plafonne à 20 objectifs par jour (422)', async () => {
    for (let i = 0; i < 20; i += 1) {
      await createGoal(alice, {
        title: `Objectif ${i + 1}`,
        horizon: 'day',
        periodKey: '2027-07-01',
      });
    }
    const res = await as(alice)
      .post('/goals', { title: 'De trop', horizon: 'day', periodKey: '2027-07-01' })
      .expect(422);
    expect(res.body.message).toMatch(/20 objectifs/);
    const list = await as(alice).get('/goals?horizon=day&periodKey=2027-07-01').expect(200);
    expect(list.body.map((g: { order: number }) => g.order)).toEqual(
      Array.from({ length: 20 }, (_, i) => i),
    );
  });

  it('essentiels : 3 par période au plus, listés en premier', async () => {
    const key = '2027-09-03';
    const a = await createGoal(alice, { title: 'A', horizon: 'day', periodKey: key });
    const b = await createGoal(alice, {
      title: 'B',
      horizon: 'day',
      periodKey: key,
      essential: true,
    });
    expect(b.essential).toBe(true);
    expect(a.essential).toBe(false);
    await createGoal(alice, { title: 'C', horizon: 'day', periodKey: key, essential: true });
    await as(alice).patch(`/goals/${a.id}`, { essential: true }).expect(200);
    const list = await as(alice).get(`/goals?horizon=day&periodKey=${key}`).expect(200);
    expect(list.body.map((g: { title: string }) => g.title)).toEqual(['A', 'B', 'C']);

    const res = await as(alice)
      .post('/goals', { title: 'D', horizon: 'day', periodKey: key, essential: true })
      .expect(422);
    expect(res.body.message).toMatch(/3 objectifs essentiels/);
    const d = await createGoal(alice, { title: 'D', horizon: 'day', periodKey: key });
    await as(alice).patch(`/goals/${d.id}`, { essential: true }).expect(422);
    // Réenregistrer un essentiel ne compte pas contre lui-même.
    await as(alice).patch(`/goals/${a.id}`, { essential: true, title: 'A bis' }).expect(200);
    // Un autre jour a sa propre limite.
    await createGoal(alice, {
      title: 'E',
      horizon: 'day',
      periodKey: '2027-09-04',
      essential: true,
    });
    // Reporter un essentiel vers un jour plein d'essentiels : refusé.
    const other = '2027-09-05';
    for (const t of ['F', 'G', 'H']) {
      await createGoal(alice, { title: t, horizon: 'day', periodKey: other, essential: true });
    }
    await as(alice).patch(`/goals/${b.id}`, { periodKey: other }).expect(422);
    await as(alice).patch(`/goals/${b.id}`, { periodKey: other, essential: false }).expect(200);
  });

  it('calcule la progression', async () => {
    const a = await createGoal(alice, { title: 'A', horizon: 'month', periodKey: '2027-08' });
    await createGoal(alice, { title: 'B', horizon: 'month', periodKey: '2027-08' });
    await createGoal(alice, { title: 'C', horizon: 'month', periodKey: '2027-08' });
    await as(alice).patch(`/goals/${a.id}`, { done: true }).expect(200);
    await as(alice)
      .get('/progress?horizon=month&periodKey=2027-08')
      .expect(200, { total: 3, done: 1, percent: 33 });
    await as(alice)
      .get('/progress?horizon=month&periodKey=2031-01')
      .expect(200, { total: 0, done: 0, percent: 0 });
  });

  it('compte les objectifs du jour par date', async () => {
    const a = await createGoal(alice, { title: 'A', horizon: 'day', periodKey: '2029-03-02' });
    await createGoal(alice, { title: 'B', horizon: 'day', periodKey: '2029-03-02' });
    await createGoal(alice, { title: 'C', horizon: 'day', periodKey: '2029-03-05' });
    await createGoal(alice, { title: 'Mois', horizon: 'month', periodKey: '2029-03' });
    await createGoal(bob, { title: 'Bob', horizon: 'day', periodKey: '2029-03-02' });
    await as(alice).patch(`/goals/${a.id}`, { done: true }).expect(200);
    await as(alice)
      .get('/goals/daily?from=2029-03-01&to=2029-03-31')
      .expect(200, [
        { date: '2029-03-02', total: 2, done: 1 },
        { date: '2029-03-05', total: 1, done: 0 },
      ]);
    await as(alice).get('/goals/daily?from=2029-01-01&to=2030-01-02').expect(400);
  });

  it('exige un filtre pour lister', async () => {
    await as(alice).get('/goals').expect(400);
    await as(alice).get('/goals?horizon=day&periodKey=2027-01').expect(400);
  });
});

describe('isolation entre utilisateurs', () => {
  it('Bob ne voit ni ne modifie les objectifs d’Alice', async () => {
    const goal = await createGoal(alice, { title: 'Secret', horizon: 'year', periodKey: '2028' });
    const list = await as(bob).get('/goals?horizon=year&periodKey=2028').expect(200);
    expect(list.body).toEqual([]);
    await as(bob).patch(`/goals/${goal.id}`, { done: true }).expect(404);
    await as(bob).delete(`/goals/${goal.id}`).expect(404);
    await as(bob)
      .post('/goals', {
        title: 'Pirate',
        horizon: 'month',
        periodKey: '2028-01',
        parentId: goal.id,
      })
      .expect(404);
    await as(alice).get(`/goals?parentId=${goal.id}`).expect(200, []);
  });

  it('un id mal formé donne 404', async () => {
    await as(alice).patch('/goals/pas-un-id', { done: true }).expect(404);
  });
});

describe('humeurs', () => {
  it('crée puis remplace la saisie du soir', async () => {
    const first = await as(alice)
      .put('/days/2027-01-15', { mood: 4, note: 'Bonne journée' })
      .expect(200);
    expect(first.body).toMatchObject({
      date: '2027-01-15',
      mood: 4,
      note: 'Bonne journée',
      source: 'manual',
    });
    const second = await as(alice).put('/days/2027-01-15', { mood: 2 }).expect(200);
    expect(second.body.id).toBe(first.body.id);
    expect(second.body.mood).toBe(2);
    expect(second.body.note).toBeUndefined();
  });

  it('liste une plage triée et isolée par utilisateur', async () => {
    await as(alice).put('/days/2027-02-03', { mood: 5 }).expect(200);
    await as(alice).put('/days/2027-02-01', { mood: 3 }).expect(200);
    await as(bob).put('/days/2027-02-02', { mood: 1 }).expect(200);
    const res = await as(alice).get('/days?from=2027-02-01&to=2027-02-28').expect(200);
    expect(res.body.map((d: { date: string }) => d.date)).toEqual(['2027-02-01', '2027-02-03']);
  });

  it('accepte une année bissextile entière, refuse plus', async () => {
    await as(alice).get('/days?from=2028-01-01&to=2028-12-31').expect(200);
    await as(alice).get('/days?from=2027-01-01&to=2028-01-02').expect(400);
    await as(alice).get('/days?from=2027-02-10&to=2027-02-01').expect(400);
  });

  it('valide la date et l’humeur', async () => {
    await as(alice).put('/days/2027-02-30', { mood: 3 }).expect(400);
    await as(alice).put('/days/2027-02-01', { mood: 6 }).expect(400);
  });
});

describe('bilans du mois', () => {
  it('404 tant que le bilan n’existe pas, puis l’enregistre et le remplace', async () => {
    const missing = await as(alice).get('/reviews/2027-01').expect(404);
    expect(missing.body.message).toBe('Pas encore de bilan pour ce mois');

    await as(alice)
      .put('/reviews/2027-01', { plus: ['3 sorties par semaine'], minus: ['Trop d’écrans'] })
      .expect(200);
    const updated = await as(alice)
      .put('/reviews/2027-01', { plus: ['Semi bouclé'], minus: [] })
      .expect(200);
    expect(updated.body).toMatchObject({ month: '2027-01', plus: ['Semi bouclé'], minus: [] });
    await as(alice).get('/reviews/2027-01').expect(200);
    await as(bob).get('/reviews/2027-01').expect(404);
  });

  it('valide le mois et les lignes', async () => {
    await as(alice).put('/reviews/2027-13', { plus: [], minus: [] }).expect(400);
    await as(alice)
      .put('/reviews/2027-02', { plus: [''], minus: [] })
      .expect(400);
  });
});

describe('wrap annuel', () => {
  it('renvoie objectifs, humeurs et bilans de l’année, et seulement ceux-là', async () => {
    await createGoal(alice, { title: 'An', horizon: 'year', periodKey: '2031' });
    await createGoal(alice, { title: 'Mois', horizon: 'month', periodKey: '2031-05' });
    await createGoal(alice, { title: 'Jour', horizon: 'day', periodKey: '2031-12-31' });
    await createGoal(alice, { title: 'Après', horizon: 'day', periodKey: '2032-01-01' });
    await createGoal(bob, { title: 'Bob', horizon: 'year', periodKey: '2031' });
    await as(alice).put('/days/2031-06-01', { mood: 4 }).expect(200);
    await as(alice)
      .put('/reviews/2031-06', { plus: ['Bien'], minus: [] })
      .expect(200);
    const res = await as(alice).get('/wrap/2031').expect(200);
    expect(res.body.year).toBe('2031');
    expect(res.body.goals.map((g: { title: string }) => g.title)).toEqual(['An', 'Mois', 'Jour']);
    expect(res.body.days).toHaveLength(1);
    expect(res.body.reviews).toHaveLength(1);
    await as(alice).get('/wrap/31').expect(400);
    await ctx.http().get('/wrap/2031').expect(401);
  });
});

describe('suppression du compte', () => {
  it('efface objectifs, humeurs et bilans', async () => {
    const carol = await signUp(ctx);
    await createGoal(carol, { title: 'Objectif', horizon: 'year', periodKey: '2027' });
    await as(carol).put('/days/2027-01-01', { mood: 3 }).expect(200);
    await as(carol)
      .put('/reviews/2027-01', { plus: ['ok'], minus: [] })
      .expect(200);
    await as(carol).delete('/me').expect(204);

    const db = ctx.app.get<Connection>(getConnectionToken());
    const userId = new Types.ObjectId(carol.id);
    for (const name of ['goals', 'day_entries', 'month_reviews']) {
      expect(await db.collection(name).countDocuments({ userId })).toBe(0);
    }
  });
});

describe('export des données', () => {
  it('rend tout le compte, et seulement le sien', async () => {
    const dan = await signUp(ctx, { name: 'Dan' });
    const other = await signUp(ctx);
    await createGoal(dan, { title: 'Courir', horizon: 'year', periodKey: '2027' });
    await createGoal(dan, { title: 'Lire', horizon: 'day', periodKey: '2026-03-02' });
    await createGoal(other, { title: 'Pas à moi', horizon: 'year', periodKey: '2027' });
    await as(dan).put('/days/2027-01-01', { mood: 4, note: 'Belle journée' }).expect(200);
    await as(dan)
      .put('/reviews/2027-01', { plus: ['ok'], minus: [] })
      .expect(200);

    const res = await as(dan).get('/me/export').expect(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toMatchObject({
      format: 'telos-export',
      version: 1,
      user: { email: dan.email, name: 'Dan' },
      days: [expect.objectContaining({ date: '2027-01-01', mood: 4, note: 'Belle journée' })],
      reviews: [expect.objectContaining({ month: '2027-01', plus: ['ok'] })],
    });
    expect(res.body.goals.map((g: { title: string }) => g.title)).toEqual(['Lire', 'Courir']);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    await ctx.http().get('/me/export').expect(401);
  });
});

describe('pages légales', () => {
  it('sert CGU et confidentialité sans jeton, 404 sinon', async () => {
    const res = await ctx.http().get('/legal/confidentialite').expect(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Politique de confidentialité');
    await ctx.http().get('/legal/cgu').expect(200);
    await ctx.http().get('/legal/autre').expect(404);
  });
});
