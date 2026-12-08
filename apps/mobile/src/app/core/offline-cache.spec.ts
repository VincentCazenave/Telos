import type { DayEntry, Goal } from '@telos/shared';
import {
  applyMutation,
  type CacheMap,
  deriveFromCache,
  isCacheable,
  isQueueable,
  replaceId,
} from './offline-cache';

const goal = (o: Partial<Goal>): Goal =>
  ({
    id: 'g',
    userId: 'u1',
    title: 'x',
    horizon: 'day',
    periodKey: '2026-12-07',
    done: false,
    essential: false,
    order: 0,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    ...o,
  }) as Goal;
const TODAY = '/goals?horizon=day&periodKey=2026-12-07';
const TOMORROW = '/goals?horizon=day&periodKey=2026-12-08';
let n = 0;
const ctx = { userId: 'u1', now: '2026-12-07T20:00:00Z', newId: () => `local-${n++}` };

describe('cache hors ligne', () => {
  it('sait ce qui se garde et ce qui se met en file', () => {
    expect(isCacheable('/goals?horizon=day&periodKey=2026-12-07')).toBe(true);
    expect(isCacheable('/me')).toBe(true);
    expect(isCacheable('/me/export')).toBe(false);
    expect(isCacheable('/voice/status')).toBe(false);
    expect(isQueueable('PATCH', '/goals/abc')).toBe(true);
    expect(isQueueable('PUT', '/days/2026-12-07')).toBe(true);
    expect(isQueueable('POST', '/voice/evening')).toBe(false);
    expect(isQueueable('PATCH', '/me')).toBe(false);
    expect(isQueueable('GET', '/goals')).toBe(false);
  });

  it('coche un objectif hors ligne, dans toutes les listes', () => {
    const cache: CacheMap = {
      [TODAY]: [goal({ id: 'a', parentId: 'm' }), goal({ id: 'b', order: 1 })],
      '/goals?parentId=m': [goal({ id: 'a', parentId: 'm' })],
    };
    const r = applyMutation(
      cache,
      { method: 'PATCH', path: '/goals/a', body: { done: true } },
      ctx,
    );
    expect(r?.response).toMatchObject({ id: 'a', done: true, doneAt: ctx.now });
    expect((r?.cache[TODAY] as Goal[])[0]?.done).toBe(true);
    expect((r?.cache['/goals?parentId=m'] as Goal[])[0]?.done).toBe(true);
  });

  it('reporte à demain : l’objectif change de liste', () => {
    const cache: CacheMap = { [TODAY]: [goal({ id: 'a' })], [TOMORROW]: [] };
    const r = applyMutation(
      cache,
      { method: 'PATCH', path: '/goals/a', body: { periodKey: '2026-12-08', parentId: null } },
      ctx,
    );
    expect(r?.cache[TODAY]).toEqual([]);
    expect((r?.cache[TOMORROW] as Goal[]).map((g) => g.id)).toEqual(['a']);
  });

  it('crée un objectif avec un id provisoire, essentiels en tête', () => {
    const cache: CacheMap = { [TODAY]: [goal({ id: 'a' })] };
    const r = applyMutation(
      cache,
      {
        method: 'POST',
        path: '/goals',
        body: { title: 'Neuf', horizon: 'day', periodKey: '2026-12-07', essential: true },
      },
      ctx,
    );
    expect(r?.localId).toMatch(/^local-/);
    expect((r?.cache[TODAY] as Goal[]).map((g) => g.title)).toEqual(['Neuf', 'x']);
    const real = replaceId(r?.cache ?? {}, r?.localId ?? '', 'vrai-id');
    expect((real[TODAY] as Goal[])[0]?.id).toBe('vrai-id');
  });

  it('supprime un objectif et détache ses sous-objectifs', () => {
    const cache: CacheMap = {
      '/goals?horizon=month&periodKey=2026-12': [
        goal({ id: 'm', horizon: 'month', periodKey: '2026-12' }),
      ],
      [TODAY]: [goal({ id: 'a', parentId: 'm' })],
    };
    const r = applyMutation(cache, { method: 'DELETE', path: '/goals/m', body: null }, ctx);
    expect(r?.cache['/goals?horizon=month&periodKey=2026-12']).toEqual([]);
    expect((r?.cache[TODAY] as Goal[])[0]?.parentId).toBeUndefined();
  });

  it('note la soirée dans les plages en cache qui la contiennent', () => {
    const cache: CacheMap = {
      '/days?from=2026-01-01&to=2026-12-31': [],
      '/days?from=2026-12-07&to=2026-12-07': [],
      '/days?from=2027-01-01&to=2027-12-31': [],
    };
    const r = applyMutation(
      cache,
      {
        method: 'PUT',
        path: '/days/2026-12-07',
        body: { mood: 4, note: 'Bien', source: 'manual' },
      },
      ctx,
    );
    expect(r?.response).toMatchObject({ date: '2026-12-07', mood: 4, note: 'Bien' });
    expect(r?.cache['/days?from=2026-12-07&to=2026-12-07']).toHaveLength(1);
    expect(r?.cache['/days?from=2026-01-01&to=2026-12-31']).toHaveLength(1);
    expect(r?.cache['/days?from=2027-01-01&to=2027-12-31']).toHaveLength(0);
  });

  it('reconstitue une liste jamais chargée à partir du reste', () => {
    const cache: CacheMap = {
      [TODAY]: [goal({ id: 'a' })],
      '/days?from=2026-01-01&to=2026-12-31': [{ date: '2026-12-06', mood: 3 } as DayEntry],
    };
    expect(deriveFromCache(cache, TOMORROW)).toEqual([]);
    expect(deriveFromCache(cache, '/goals?parentId=zz')).toEqual([]);
    expect(deriveFromCache(cache, '/days?from=2026-12-06&to=2026-12-06')).toHaveLength(1);
    expect(deriveFromCache(cache, '/progress?horizon=day&periodKey=2026-12-07')).toBeNull();
  });

  it('refuse de simuler la modification d’un objectif inconnu', () => {
    expect(
      applyMutation({}, { method: 'PATCH', path: '/goals/x', body: { done: true } }, ctx),
    ).toBeNull();
  });
});
