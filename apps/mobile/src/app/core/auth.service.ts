import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import type { AuthProvider, AuthTokens, User } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';
import { OfflineStore } from './offline-store';
import { TokenStorage } from './token-storage';

export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

export interface Credentials {
  email: string;
  password: string;
}

/** Profil envoyé à l'inscription (choisi pendant l'onboarding). */
export type RegisterPayload = Credentials &
  Partial<Pick<User, 'name' | 'companion' | 'theme' | 'reminders' | 'timezone'>>;

interface AuthResult extends AuthTokens {
  user: User;
}

/** Erreur levée quand la session ne peut pas être prolongée. */
export class SessionExpiredError extends Error {
  constructor() {
    super('Session expirée');
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  private readonly storage = inject(TokenStorage);
  private readonly offline = inject(OfflineStore);

  private readonly _user = signal<User | null>(null);
  private readonly _status = signal<AuthStatus>('unknown');
  /** Le jeton d'accès (15 min) ne vit qu'en mémoire. */
  private accessToken: string | null = null;
  /** Un seul rafraîchissement à la fois : le jeton est à usage unique. */
  private refreshing: Promise<string> | null = null;

  readonly user = this._user.asReadonly();
  readonly status = this._status.asReadonly();
  readonly isAuthenticated = computed(() => this._status() === 'authenticated');

  get token(): string | null {
    return this.accessToken;
  }

  /** Au démarrage : reprend la session si un jeton de rafraîchissement est stocké. */
  async restore(): Promise<void> {
    if (!(await this.storage.get())) {
      this._status.set('anonymous');
      return;
    }
    try {
      await this.refreshAccessToken();
      await this.loadMe();
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        await this.clear();
        return;
      }
      // Hors ligne : on garde la session, avec le profil gardé sur le téléphone.
      this._status.set('authenticated');
      await this.loadMe().catch(() => undefined);
    }
  }

  async login(credentials: Credentials): Promise<User> {
    return this.open(
      await firstValueFrom(this.http.post<AuthResult>(`${this.api}/auth/login`, credentials)),
    );
  }

  /** Demande un code par email. L'API répond pareil que le compte existe ou non. */
  async forgotPassword(email: string): Promise<void> {
    await firstValueFrom(this.http.post<void>(`${this.api}/auth/password/forgot`, { email }));
  }

  /** Change le mot de passe avec le code reçu, puis ouvre une session. */
  async resetPassword(payload: { email: string; code: string; password: string }): Promise<User> {
    return this.open(
      await firstValueFrom(this.http.post<AuthResult>(`${this.api}/auth/password/reset`, payload)),
    );
  }

  async register(payload: RegisterPayload): Promise<User> {
    return this.open(
      await firstValueFrom(this.http.post<AuthResult>(`${this.api}/auth/register`, payload)),
    );
  }

  /**
   * Connexion avec le jeton d'identité Google ou Apple. Le profil n'est appliqué
   * que si le compte est créé ; `created` le dit.
   */
  async social(
    provider: AuthProvider,
    idToken: string,
    profile: Omit<RegisterPayload, keyof Credentials> = {},
  ): Promise<{ user: User; created: boolean }> {
    const result = await firstValueFrom(
      this.http.post<AuthResult & { created: boolean }>(`${this.api}/auth/social`, {
        provider,
        idToken,
        ...profile,
      }),
    );
    return { user: await this.open(result), created: result.created };
  }

  async logout(): Promise<void> {
    const refreshToken = await this.storage.get();
    if (refreshToken) {
      // La session locale est fermée même si l'API ne répond pas.
      await firstValueFrom(this.http.post(`${this.api}/auth/logout`, { refreshToken })).catch(
        () => undefined,
      );
    }
    await this.clear();
  }

  /** Met à jour le profil affiché après un PATCH /me. */
  setUser(user: User): void {
    this._user.set(user);
  }

  async loadMe(): Promise<User> {
    const user = await firstValueFrom(this.http.get<User>(`${this.api}/me`));
    this._user.set(user);
    this._status.set('authenticated');
    return user;
  }

  /**
   * Obtient un nouveau jeton d'accès. Les appels simultanés partagent la même requête.
   * Rejette avec SessionExpiredError si l'API refuse le jeton de rafraîchissement.
   */
  refreshAccessToken(): Promise<string> {
    this.refreshing ??= this.doRefresh().finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  async clear(): Promise<void> {
    this.accessToken = null;
    this._user.set(null);
    this._status.set('anonymous');
    await this.storage.clear();
    await this.offline.reset();
  }

  private async doRefresh(): Promise<string> {
    const refreshToken = await this.storage.get();
    if (!refreshToken) throw new SessionExpiredError();
    try {
      const tokens = await firstValueFrom(
        this.http.post<AuthTokens>(`${this.api}/auth/refresh`, { refreshToken }),
      );
      await this.storage.set(tokens.refreshToken);
      this.accessToken = tokens.accessToken;
      return tokens.accessToken;
    } catch (error) {
      if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 400)) {
        throw new SessionExpiredError();
      }
      throw error;
    }
  }

  private async open(result: AuthResult): Promise<User> {
    this.accessToken = result.accessToken;
    await this.storage.set(result.refreshToken);
    this._user.set(result.user);
    this._status.set('authenticated');
    return result.user;
  }
}
