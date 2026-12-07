import { HttpClient } from '@angular/common/http';
import { inject, Injectable, InjectionToken, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import type { PushPlatform } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { API_URL } from './api';

export const PUSH_ENABLED = new InjectionToken<boolean>('PUSH_ENABLED', {
  providedIn: 'root',
  factory: () => environment.pushEnabled,
});

/**
 * Notifications push serveur. Quand le téléphone est inscrit, c'est le serveur
 * qui envoie les rappels (et seulement s'il reste quelque chose à faire) :
 * les rappels locaux sont alors coupés.
 */
@Injectable({ providedIn: 'root' })
export class Push {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  private readonly router = inject(Router);
  private readonly enabled = inject(PUSH_ENABLED) && Capacitor.isNativePlatform();
  private token: string | null = null;
  private listening = false;

  /** true quand le serveur a enregistré ce téléphone. */
  readonly active = signal(false);

  /**
   * Inscrit le téléphone si les notifications sont autorisées (la demande est
   * faite pendant l'onboarding ou dans le profil). Renvoie true si c'est fait.
   */
  async start(): Promise<boolean> {
    if (!this.enabled) return false;
    try {
      if ((await PushNotifications.checkPermissions()).receive !== 'granted') return false;
      this.listen();
      const token = await new Promise<string>((resolve, reject) => {
        void PushNotifications.addListener('registration', (t) => resolve(t.value));
        void PushNotifications.addListener('registrationError', (e) => reject(new Error(e.error)));
        void PushNotifications.register();
      });
      const platform = Capacitor.getPlatform() as PushPlatform;
      await firstValueFrom(this.http.put(`${this.api}/devices`, { token, platform }));
      this.token = token;
      this.active.set(true);
      return true;
    } catch {
      this.active.set(false);
      return false; // les rappels locaux prennent le relais
    }
  }

  /** À la déconnexion, tant que le jeton d'accès est encore valable. */
  async stop(): Promise<void> {
    if (!this.token) return;
    const token = this.token;
    this.token = null;
    this.active.set(false);
    await firstValueFrom(
      this.http.delete(`${this.api}/devices/${encodeURIComponent(token)}`),
    ).catch(() => undefined);
  }

  /** Un tap sur une notification ouvre l'écran indiqué par le serveur. */
  private listen(): void {
    if (this.listening) return;
    this.listening = true;
    void PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const route = (action.notification.data as { route?: unknown } | undefined)?.route;
      if (typeof route === 'string' && route.startsWith('/')) void this.router.navigateByUrl(route);
    });
  }
}
