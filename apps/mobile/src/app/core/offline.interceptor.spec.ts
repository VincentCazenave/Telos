import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import type { Goal } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';
import { offlineInterceptor } from './offline.interceptor';
import { OfflineStore } from './offline-store';

const API = 'https://api.test';
const LIST = `${API}/goals?horizon=day&periodKey=2026-12-07`;
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const offline = (backend: HttpTestingController, url: string): void =>
  backend.expectOne(url).error(new ProgressEvent('error'), { status: 0 });

const goal = {
  id: 'a',
  userId: 'u1',
  title: 'Lire',
  horizon: 'day',
  periodKey: '2026-12-07',
  done: false,
  essential: false,
  order: 0,
  createdAt: 'x',
  updatedAt: 'x',
} as Goal;

describe('hors ligne', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let store: OfflineStore;

  beforeEach(async () => {
    await Preferences.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([offlineInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    store = TestBed.inject(OfflineStore);
  });

  async function loadList(): Promise<Goal[]> {
    const res = firstValueFrom(
      http.get<Goal[]>(`${API}/goals`, { params: { horizon: 'day', periodKey: '2026-12-07' } }),
    );
    await flush();
    return res;
  }

  it('relit la dernière réponse sans réseau', async () => {
    const first = loadList();
    await flush();
    backend.expectOne(LIST).flush([goal]);
    expect(await first).toEqual([goal]);

    const again = loadList();
    await flush();
    offline(backend, LIST);
    expect(await again).toEqual([goal]);
    expect(store.offline()).toBe(true);
  });

  it('coche hors ligne, puis renvoie le changement au retour du réseau', async () => {
    const first = loadList();
    await flush();
    backend.expectOne(LIST).flush([goal]);
    await first;

    const patch = firstValueFrom(http.patch<Goal>(`${API}/goals/a`, { done: true }));
    await flush();
    offline(backend, `${API}/goals/a`);
    await flush();
    // Tentative de rejeu immédiate, toujours sans réseau.
    offline(backend, `${API}/goals/a`);
    expect((await patch).done).toBe(true);
    expect(store.pending()).toBe(1);

    // La liste relue hors ligne montre l'objectif coché.
    const list = loadList();
    // Avant de lire, l'app retente d'envoyer ce qui attend (toujours sans réseau).
    let read = backend.match(LIST);
    for (let i = 0; i < 5 && read.length === 0; i += 1) {
      for (const r of backend.match(`${API}/goals/a`)) {
        r.error(new ProgressEvent('error'), { status: 0 });
      }
      await flush();
      read = backend.match(LIST);
    }
    read[0]?.error(new ProgressEvent('error'), { status: 0 });
    expect((await list)[0]?.done).toBe(true);

    // Le réseau revient : le changement part, puis la lecture.
    const sync = store.flush();
    await flush();
    const replay = backend.expectOne(`${API}/goals/a`);
    expect(replay.request.body).toEqual({ done: true });
    replay.flush({ ...goal, done: true, doneAt: 'y' });
    await sync;
    expect(store.pending()).toBe(0);
    expect(store.offline()).toBe(false);
  });

  it('une lecture de bilan jamais ouvert répond 404 hors ligne (l’app le préremplit)', async () => {
    const res = firstValueFrom(http.get(`${API}/reviews/2026-12`)).catch(
      (e: { status: number }) => e.status,
    );
    await flush();
    offline(backend, `${API}/reviews/2026-12`);
    expect(await res).toBe(404);
  });
});
