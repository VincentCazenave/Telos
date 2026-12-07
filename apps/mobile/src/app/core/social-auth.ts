import { inject, Injectable, InjectionToken } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import type { AuthProvider } from '@telos/shared';
import { environment } from '../../environments/environment';

export interface SocialConfig {
  googleWebClientId: string;
  googleIosClientId: string;
}

export const SOCIAL_CONFIG = new InjectionToken<SocialConfig>('SOCIAL_CONFIG', {
  providedIn: 'root',
  factory: () => environment.social,
});

/** L'utilisateur a fermé la fenêtre du fournisseur : pas un vrai échec. */
export class SocialCancelledError extends Error {
  constructor() {
    super('Connexion annulée');
  }
}

/** Identifiant du bundle iOS : c'est l'audience des jetons Apple (APPLE_CLIENT_IDS côté API). */
const APP_ID = 'fr.telos.app';

const CANCELLED = /cancel|annul|closed|1001|12501/i;

/**
 * Récupère un jeton d'identité Google ou Apple sur le téléphone. L'API le
 * vérifie ensuite (signature, audience, email vérifié) avant d'ouvrir la session.
 */
@Injectable({ providedIn: 'root' })
export class SocialAuth {
  private readonly config = inject(SOCIAL_CONFIG);
  private readonly platform = Capacitor.getPlatform();
  private ready: Promise<void> | null = null;

  /**
   * Fournisseurs proposés sur ce téléphone. Apple sur iPhone seulement, et en
   * premier : l'App Store l'impose dès qu'une connexion Google est proposée.
   */
  providers(): AuthProvider[] {
    if (!this.config.googleWebClientId) return [];
    return this.platform === 'ios' ? ['apple', 'google'] : ['google'];
  }

  async idToken(provider: AuthProvider): Promise<string> {
    await this.init();
    try {
      const res =
        provider === 'google'
          ? // Pas de `scopes` : email et profil sont inclus, et Android les refuse sans MainActivity modifiée.
            await SocialLogin.login({ provider: 'google', options: {} })
          : await SocialLogin.login({ provider: 'apple', options: { scopes: ['email', 'name'] } });
      const token = 'idToken' in res.result ? res.result.idToken : null;
      if (!token) throw new Error('Jeton d’identité absent');
      return token;
    } catch (error) {
      if (error instanceof Error && CANCELLED.test(error.message)) throw new SocialCancelledError();
      throw error;
    }
  }

  private init(): Promise<void> {
    this.ready ??= SocialLogin.initialize({
      ...(this.config.googleWebClientId
        ? {
            google: {
              webClientId: this.config.googleWebClientId,
              ...(this.config.googleIosClientId
                ? {
                    iOSClientId: this.config.googleIosClientId,
                    iOSServerClientId: this.config.googleWebClientId,
                  }
                : {}),
            },
          }
        : {}),
      // Sur iOS, Sign in with Apple est natif : pas d'URL de retour.
      ...(this.platform === 'ios' ? { apple: { clientId: APP_ID, redirectUrl: '' } } : {}),
    });
    return this.ready;
  }
}
