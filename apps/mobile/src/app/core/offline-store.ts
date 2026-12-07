import { HttpClient, HttpContext, HttpContextToken, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, Injector, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import type { User } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';
import {
  applyMutation,
  type CacheMap,
  deriveFromCache,
  LOCAL_ID_PREFIX,
  type Mutation,
  type QueuedMutation,
  replaceId,
} from './offline-cache';

/** Requêtes du rejeu : elles ne repassent pas par la file hors ligne. */
export const SKIP_OFFLINE = new HttpContextToken<boolean>(() => false);

const STORAGE_KEY = 'telos.offline';

export const isNetworkError = (error: unknown): error is HttpErrorResponse =>
  error instanceof HttpErrorResponse && error.status === 0;

/**
 * Mémoire hors ligne de l'app : dernières réponses de l'API et changements en
 * attente, gardés sur le téléphone et rejoués dans l'ordre dès que le réseau revient.
 */
@Injectable({ providedIn: 'root' })
export class OfflineStore {
  private readonly injector = inject(Injector);
  private readonly api = inject(API_URL);
  private cache: CacheMap = {};
  private queue: QueuedMutation[] = [];
  private flushing: Promise<void> | null = null;
  private readonly loaded: Promise<void>;

  /** Le dernier appel a échoué faute de réseau. */
  readonly offline = signal(false);
  /** Changements faits hors ligne, pas encore envoyés. */
  readonly pending = signal(0);
  readonly syncing = signal(false);
  /** Changements refusés par l'API au rejeu (ex. limite atteinte entre-temps). */
  readonly dropped = signal(0);

  constructor() {
    this.loaded = this.load();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => void this.flush());
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void this.flush();
      });
    }
  }

  hasPending(): boolean {
    return this.queue.length > 0;
  }

  /** Avant une lecture : on envoie d'abord ce qui attend, pour lire l'état à jour. */
  async beforeRead(): Promise<void> {
    await this.loaded;
    if (this.queue.length > 0) await this.flush();
  }

  async remember(path: string, body: unknown): Promise<void> {
    await this.loaded;
    this.offline.set(false);
    this.cache = { ...this.cache, [path]: body };
    await this.persist();
  }

  /** Réponse en cache (ou reconstituée) pour une lecture sans réseau ; null sinon. */
  recall(path: string): unknown {
    this.offline.set(true);
    return deriveFromCache(this.cache, path);
  }

  /** Changement réussi en ligne : le cache suit la réponse de l'API. */
  async applyServer(m: Mutation, response: unknown): Promise<void> {
    await this.loaded;
    this.offline.set(false);
    const result = applyMutation(this.cache, m, this.context(), response ?? undefined);
    if (result) {
      this.cache = result.cache;
      await this.persist();
    }
  }

  /**
   * Changement sans réseau : appliqué au cache, mis en file, et sa réponse
   * simulée renvoyée à l'écran. Null s'il ne peut pas être fait hors ligne.
   */
  async enqueue(m: Mutation): Promise<{ response: unknown } | null> {
    await this.loaded;
    const result = applyMutation(this.cache, m, this.context());
    if (!result) return null;
    this.cache = result.cache;
    this.queue = [...this.queue, { ...m, ...(result.localId ? { localId: result.localId } : {}) }];
    this.pending.set(this.queue.length);
    await this.persist();
    void this.flush();
    return { response: result.response };
  }

  /** Rejoue la file dans l'ordre ; s'arrête au premier échec réseau. */
  flush(): Promise<void> {
    this.flushing ??= this.doFlush().finally(() => {
      this.flushing = null;
    });
    return this.flushing;
  }

  /** Déconnexion : rien ne doit rester d'un compte sur le téléphone. */
  async reset(): Promise<void> {
    this.cache = {};
    this.queue = [];
    this.pending.set(0);
    this.dropped.set(0);
    this.offline.set(false);
    await Preferences.remove({ key: STORAGE_KEY });
  }

  dismissDropped(): void {
    this.dropped.set(0);
  }

  private async doFlush(): Promise<void> {
    await this.loaded;
    if (this.queue.length === 0) return;
    const http = this.injector.get(HttpClient);
    const context = new HttpContext().set(SKIP_OFFLINE, true);
    this.syncing.set(true);
    try {
      while (this.queue.length > 0) {
        const op = this.queue[0] as QueuedMutation;
        // Un objectif créé hors ligne et pas encore envoyé : on attend son vrai id.
        if (op.method !== 'POST' && op.path.includes(LOCAL_ID_PREFIX)) {
          this.queue = this.queue.slice(1);
          continue;
        }
        let response: unknown;
        try {
          response = await firstValueFrom(
            http.request(op.method, `${this.api}${op.path}`, {
              body: op.body ?? undefined,
              context,
            }),
          );
        } catch (error) {
          if (isNetworkError(error)) {
            this.offline.set(true);
            return;
          }
          // Refusé par l'API : on l'abandonne, le prochain chargement remettra le cache d'aplomb.
          this.queue = this.queue.slice(1);
          this.dropped.update((n) => n + 1);
          continue;
        }
        this.queue = this.queue.slice(1);
        if (op.localId && response && typeof response === 'object' && 'id' in response) {
          const realId = String((response as { id: unknown }).id);
          this.cache = replaceId(this.cache, op.localId, realId);
          this.queue = replaceId(this.queue, op.localId, realId);
        }
        const applied = applyMutation(this.cache, op, this.context(), response ?? undefined);
        if (applied) this.cache = applied.cache;
        this.offline.set(false);
      }
    } finally {
      this.pending.set(this.queue.length);
      this.syncing.set(false);
      await this.persist();
    }
  }

  private context(): { userId: string; now: string; newId: () => string } {
    return {
      userId: (this.cache['/me'] as User | undefined)?.id ?? '',
      now: new Date().toISOString(),
      newId: () =>
        `${LOCAL_ID_PREFIX}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    };
  }

  private async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: STORAGE_KEY });
      if (!value) return;
      const saved = JSON.parse(value) as { cache?: CacheMap; queue?: QueuedMutation[] };
      this.cache = saved.cache ?? {};
      this.queue = saved.queue ?? [];
      this.pending.set(this.queue.length);
    } catch {
      // stockage illisible : on repart de zéro
    }
  }

  private async persist(): Promise<void> {
    try {
      await Preferences.set({
        key: STORAGE_KEY,
        value: JSON.stringify({ cache: this.cache, queue: this.queue }),
      });
    } catch {
      // stockage plein : l'app continue en ligne
    }
  }
}
