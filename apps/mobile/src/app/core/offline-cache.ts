import type { DayEntry, Goal, MonthReview } from '@telos/shared';

/**
 * Cache hors ligne : réponses GET de l'API, rangées par chemin (sans l'URL de
 * l'API), et changements faits sans réseau, rejoués au retour de la connexion.
 * Ce fichier ne contient que du calcul (testé à part) ; le stockage est dans OfflineStore.
 */
export type CacheMap = Record<string, unknown>;

export type MutationMethod = 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface Mutation {
  method: MutationMethod;
  /** Chemin sans l'URL de l'API, ex. '/goals/abc'. */
  path: string;
  body: Record<string, unknown> | null;
}

export interface QueuedMutation extends Mutation {
  /** Id provisoire donné à un objectif créé hors ligne (POST /goals). */
  localId?: string;
}

export interface MutationContext {
  userId: string;
  now: string;
  newId: () => string;
}

export const LOCAL_ID_PREFIX = 'local-';
export const isLocalId = (id: unknown): boolean =>
  typeof id === 'string' && id.startsWith(LOCAL_ID_PREFIX);

const QUEUEABLE: readonly RegExp[] = [
  /^\/goals$/,
  /^\/goals\/(?!daily$)[^/?]+$/,
  /^\/days\/\d{4}-\d{2}-\d{2}$/,
  /^\/reviews\/\d{4}-\d{2}$/,
];

/** Les changements que l'app sait faire sans réseau. */
export function isQueueable(method: string, path: string): method is MutationMethod {
  if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) return false;
  return QUEUEABLE.some((re) => re.test(path));
}

/** Les lectures gardées en cache (pas l'export, la voix, les appareils…). */
export function isCacheable(path: string): boolean {
  return /^\/(me|goals|days|reviews|progress|wrap)(\/|\?|$)/.test(path) && path !== '/me/export';
}

function params(key: string): URLSearchParams {
  const i = key.indexOf('?');
  return new URLSearchParams(i >= 0 ? key.slice(i + 1) : '');
}

const goalListKeys = (cache: CacheMap): string[] =>
  Object.keys(cache).filter((k) => k.startsWith('/goals?') && Array.isArray(cache[k]));

const dayRangeKeys = (cache: CacheMap): string[] =>
  Object.keys(cache).filter((k) => k.startsWith('/days?') && Array.isArray(cache[k]));

function goalMatches(key: string, goal: Goal): boolean {
  const p = params(key);
  const parentId = p.get('parentId');
  if (parentId) return goal.parentId === parentId;
  return goal.horizon === p.get('horizon') && goal.periodKey === p.get('periodKey');
}

const isEssential = (g: Goal): boolean => Boolean(g.essential);

/** Même ordre que l'API : essentiels d'abord, puis l'ordre choisi. */
function sortGoals(list: Goal[]): Goal[] {
  return [...list].sort(
    (a, b) =>
      Number(isEssential(b)) - Number(isEssential(a)) ||
      a.order - b.order ||
      a.createdAt.localeCompare(b.createdAt),
  );
}

function allGoals(cache: CacheMap): Map<string, Goal> {
  const byId = new Map<string, Goal>();
  for (const key of goalListKeys(cache)) {
    for (const g of cache[key] as Goal[]) byId.set(g.id, g);
  }
  return byId;
}

function allDays(cache: CacheMap): Map<string, DayEntry> {
  const byDate = new Map<string, DayEntry>();
  for (const key of dayRangeKeys(cache)) {
    for (const d of cache[key] as DayEntry[]) byDate.set(d.date, d);
  }
  return byDate;
}

/** Remplace un objectif dans toutes les listes en cache (ou l'en retire si `goal` est null). */
function placeGoal(cache: CacheMap, id: string, goal: Goal | null): CacheMap {
  const next = { ...cache };
  for (const key of goalListKeys(cache)) {
    const list = (cache[key] as Goal[]).filter((g) => g.id !== id);
    if (goal && goalMatches(key, goal)) list.push(goal);
    next[key] = sortGoals(list);
  }
  return next;
}

function placeDay(cache: CacheMap, entry: DayEntry): CacheMap {
  const next = { ...cache };
  for (const key of dayRangeKeys(cache)) {
    const p = params(key);
    const from = p.get('from') ?? '';
    const to = p.get('to') ?? '';
    if (entry.date < from || entry.date > to) continue;
    const list = (cache[key] as DayEntry[]).filter((d) => d.date !== entry.date);
    list.push(entry);
    next[key] = list.sort((a, b) => a.date.localeCompare(b.date));
  }
  return next;
}

/**
 * Lecture hors ligne d'une liste jamais chargée (ex. le jour d'après) : on la
 * reconstitue à partir des autres listes en cache. Null si on ne sait pas.
 */
export function deriveFromCache(cache: CacheMap, key: string): unknown {
  if (key in cache) return cache[key];
  const p = params(key);
  if (
    key.startsWith('/goals?') &&
    (p.get('parentId') || (p.get('horizon') && p.get('periodKey')))
  ) {
    return sortGoals([...allGoals(cache).values()].filter((g) => goalMatches(key, g)));
  }
  if (key.startsWith('/days?') && p.get('from') && p.get('to')) {
    const from = p.get('from') ?? '';
    const to = p.get('to') ?? '';
    return [...allDays(cache).values()]
      .filter((d) => d.date >= from && d.date <= to)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  return null;
}

/**
 * Applique un changement au cache. Avec `server` (réponse de l'API), c'est elle
 * qui fait foi ; sans (hors ligne), la réponse est calculée sur place.
 * Renvoie null si le changement ne peut pas être simulé hors ligne.
 */
export function applyMutation(
  cache: CacheMap,
  m: Mutation,
  ctx: MutationContext,
  server?: unknown,
): { cache: CacheMap; response: unknown; localId?: string } | null {
  const body = m.body ?? {};
  const [, resource, id] = m.path.split('/');

  if (resource === 'goals' && m.method === 'POST') {
    const localId = server ? undefined : ctx.newId();
    const goal =
      (server as Goal | undefined) ??
      ({
        id: localId,
        userId: ctx.userId,
        done: false,
        essential: false,
        order: 10_000,
        createdAt: ctx.now,
        updatedAt: ctx.now,
        ...body,
      } as unknown as Goal);
    return { cache: placeGoal(cache, goal.id, goal), response: goal, localId };
  }

  if (resource === 'goals' && id && m.method === 'PATCH') {
    const old = allGoals(cache).get(id);
    let goal = server as Goal | undefined;
    if (!goal) {
      if (!old) return null;
      const merged: Record<string, unknown> = { ...old, updatedAt: ctx.now };
      for (const [k, v] of Object.entries(body)) {
        if (v === null || v === '') delete merged[k];
        else merged[k] = v;
      }
      if (body['done'] === true && !old.done) merged['doneAt'] = ctx.now;
      if (body['done'] === false) delete merged['doneAt'];
      goal = merged as unknown as Goal;
    }
    return { cache: placeGoal(cache, id, goal), response: goal };
  }

  if (resource === 'goals' && id && m.method === 'DELETE') {
    let next = placeGoal(cache, id, null);
    // Comme l'API : les sous-objectifs restent, détachés.
    for (const child of allGoals(next).values()) {
      if (child.parentId === id) {
        const detached: Goal = { ...child };
        delete detached.parentId;
        next = placeGoal(next, child.id, detached);
      }
    }
    return { cache: next, response: null };
  }

  if (resource === 'days' && id && m.method === 'PUT') {
    const old = allDays(cache).get(id);
    const entry =
      (server as DayEntry | undefined) ??
      ({
        id: old?.id ?? ctx.newId(),
        userId: ctx.userId,
        date: id,
        mood: body['mood'],
        ...(typeof body['note'] === 'string' && body['note'] ? { note: body['note'] } : {}),
        source: (body['source'] as DayEntry['source'] | undefined) ?? 'manual',
        createdAt: old?.createdAt ?? ctx.now,
        updatedAt: ctx.now,
      } as DayEntry);
    return { cache: placeDay(cache, entry), response: entry };
  }

  if (resource === 'reviews' && id && m.method === 'PUT') {
    const key = `/reviews/${id}`;
    const old = cache[key] as MonthReview | undefined;
    const review =
      (server as MonthReview | undefined) ??
      ({
        id: old?.id ?? ctx.newId(),
        userId: ctx.userId,
        month: id,
        plus: (body['plus'] as string[] | undefined) ?? [],
        minus: (body['minus'] as string[] | undefined) ?? [],
        createdAt: old?.createdAt ?? ctx.now,
        updatedAt: ctx.now,
      } as MonthReview);
    return { cache: { ...cache, [key]: review }, response: review };
  }

  return null;
}

/** Après la création réelle d'un objectif : son id provisoire est remplacé partout. */
export function replaceId<T>(value: T, localId: string, realId: string): T {
  return JSON.parse(JSON.stringify(value).split(localId).join(realId)) as T;
}
