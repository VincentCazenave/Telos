import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { LocalNotifications } from '@capacitor/local-notifications';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { AuthService } from './core/auth.service';
import { Push } from './core/push';
import { Reminders } from './core/reminders';

@Component({
  selector: 'telos-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonApp, IonRouterOutlet],
  template: `<ion-app><ion-router-outlet /></ion-app>`,
})
export class AppComponent {
  private readonly auth = inject(AuthService);
  private readonly reminders = inject(Reminders);
  private readonly router = inject(Router);
  private readonly push = inject(Push);

  constructor() {
    // Les rappels suivent le profil : reprogrammés à chaque changement, annulés à la déconnexion.
    // Avec le push serveur, ce sont les notifications du serveur qui rappellent.
    effect(() => {
      const user = this.auth.user();
      if (user && this.push.active()) void this.reminders.cancelAll();
      else if (user) void this.reminders.sync(user);
      else if (this.auth.status() === 'anonymous') void this.reminders.cancelAll();
    });

    effect(() => {
      if (this.auth.isAuthenticated()) void this.push.start();
    });

    // Un tap sur un rappel ouvre l'écran concerné.
    void LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
      const route = (action.notification.extra as { route?: unknown } | undefined)?.route;
      if (typeof route === 'string' && route.startsWith('/')) void this.router.navigateByUrl(route);
    }).catch(() => undefined);
  }
}
