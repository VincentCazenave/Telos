import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { User } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { TokenStorage } from './token-storage';

const API = 'https://api.test';

class MemoryTokenStorage extends TokenStorage {
  value: string | null = null;
  get = async (): Promise<string | null> => this.value;
  set = async (token: string): Promise<void> => {
    this.value = token;
  };
  clear = async (): Promise<void> => {
    this.value = null;
  };
}

const user: User = {
  id: 'u1',
  email: 'vincent@exemple.fr',
  companion: 'grain',
  theme: 'system',
  reminders: { dayAt: '18:00', eveningAt: '21:00', monthEnabled: false },
  timezone: 'Europe/Paris',
  plan: 'free',
  createdAt: '2026-12-07T00:00:00.000Z',
  updatedAt: '2026-12-07T00:00:00.000Z',
};

/** Laisse les promesses en attente avancer (stockage asynchrone). */
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('AuthService et intercepteur', () => {
  let auth: AuthService;
  let http: HttpClient;
  let backend: HttpTestingController;
  let storage: MemoryTokenStorage;

  beforeEach(() => {
    storage = new MemoryTokenStorage();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: TokenStorage, useValue: storage },
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  async function loggedIn(): Promise<void> {
    const login = auth.login({ email: user.email, password: 'motdepasse' });
    backend
      .expectOne(`${API}/auth/login`)
      .flush({ accessToken: 'access-1', refreshToken: 'refresh-1', user });
    await login;
  }

  it('connexion : garde le jeton d’accès en mémoire et le refresh dans le stockage', async () => {
    await loggedIn();
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.user()?.email).toBe(user.email);
    expect(auth.token).toBe('access-1');
    expect(storage.value).toBe('refresh-1');
  });

  it('mot de passe oublié : demande un code puis ouvre la session avec le nouveau mot de passe', async () => {
    const forgot = auth.forgotPassword(user.email);
    const ask = backend.expectOne(`${API}/auth/password/forgot`);
    expect(ask.request.body).toEqual({ email: user.email });
    ask.flush(null, { status: 204, statusText: 'No Content' });
    await forgot;
    expect(auth.isAuthenticated()).toBe(false);

    const reset = auth.resetPassword({
      email: user.email,
      code: '012345',
      password: 'nouveau-mdp',
    });
    const req = backend.expectOne(`${API}/auth/password/reset`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ accessToken: 'access-2', refreshToken: 'refresh-2', user });
    await reset;
    expect(auth.token).toBe('access-2');
    expect(storage.value).toBe('refresh-2');
  });

  it('ajoute le jeton aux appels de l’API, pas aux autres domaines ni à /auth', async () => {
    await loggedIn();
    void firstValueFrom(http.get(`${API}/goals`));
    expect(backend.expectOne(`${API}/goals`).request.headers.get('Authorization')).toBe(
      'Bearer access-1',
    );
    void firstValueFrom(http.get('https://ailleurs.fr/x'));
    expect(backend.expectOne('https://ailleurs.fr/x').request.headers.has('Authorization')).toBe(
      false,
    );
  });

  it('sur 401 : rafraîchit une seule fois pour des requêtes simultanées, puis les rejoue', async () => {
    await loggedIn();
    const a = firstValueFrom(http.get(`${API}/goals`));
    const b = firstValueFrom(http.get(`${API}/days`));
    backend.expectOne(`${API}/goals`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${API}/days`).flush(null, { status: 401, statusText: 'Unauthorized' });
    await flush();

    const refresh = backend.expectOne(`${API}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'refresh-1' });
    refresh.flush({ accessToken: 'access-2', refreshToken: 'refresh-2' });
    await flush();

    const goals = backend.expectOne(`${API}/goals`);
    const days = backend.expectOne(`${API}/days`);
    expect(goals.request.headers.get('Authorization')).toBe('Bearer access-2');
    goals.flush([]);
    days.flush([]);
    await expect(a).resolves.toEqual([]);
    await expect(b).resolves.toEqual([]);
    expect(storage.value).toBe('refresh-2');
  });

  it('si le refresh est refusé : ferme la session et renvoie à la connexion', async () => {
    await loggedIn();
    const navigate = jest.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const call = firstValueFrom(http.get(`${API}/me`));
    backend.expectOne(`${API}/me`).flush(null, { status: 401, statusText: 'Unauthorized' });
    await flush();
    backend
      .expectOne(`${API}/auth/refresh`)
      .flush({ statusCode: 401 }, { status: 401, statusText: 'Unauthorized' });

    await expect(call).rejects.toBeDefined();
    await flush();
    expect(auth.isAuthenticated()).toBe(false);
    expect(storage.value).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/connexion');
  });

  it('restore : sans jeton stocké, l’utilisateur est anonyme', async () => {
    await auth.restore();
    expect(auth.status()).toBe('anonymous');
  });

  it('restore : reprend la session avec le jeton stocké', async () => {
    storage.value = 'refresh-9';
    const restoring = auth.restore();
    await flush();
    backend
      .expectOne(`${API}/auth/refresh`)
      .flush({ accessToken: 'a', refreshToken: 'refresh-10' });
    await flush();
    backend.expectOne(`${API}/me`).flush(user);
    await restoring;
    expect(auth.status()).toBe('authenticated');
    expect(auth.user()?.id).toBe('u1');
  });

  it('restore hors ligne : garde la session', async () => {
    storage.value = 'refresh-9';
    const restoring = auth.restore();
    await flush();
    backend.expectOne(`${API}/auth/refresh`).error(new ProgressEvent('error'));
    await flush();
    // Puis le profil gardé sur le téléphone (ici, pas de cache : nouvel échec réseau).
    for (const r of backend.match(`${API}/auth/refresh`)) r.error(new ProgressEvent('error'));
    await restoring;
    expect(auth.status()).toBe('authenticated');
    expect(storage.value).toBe('refresh-9');
  });

  it('déconnexion : prévient l’API et vide le stockage, même hors ligne', async () => {
    await loggedIn();
    const out = auth.logout();
    await flush();
    const req = backend.expectOne(`${API}/auth/logout`);
    expect(req.request.body).toEqual({ refreshToken: 'refresh-1' });
    req.error(new ProgressEvent('error'));
    await out;
    expect(auth.isAuthenticated()).toBe(false);
    expect(storage.value).toBeNull();
  });
});
