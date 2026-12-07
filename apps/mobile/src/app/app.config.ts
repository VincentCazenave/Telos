import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideZoneChangeDetection,
} from '@angular/core';
import {
  PreloadAllModules,
  provideRouter,
  RouteReuseStrategy,
  withPreloading,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';
import { AuthService } from './core/auth.service';
import { offlineInterceptor } from './core/offline.interceptor';
import { ThemeService } from './core/theme.service';
import { CapacitorTokenStorage, TokenStorage } from './core/token-storage';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideIonicAngular({ mode: 'ios' }),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideRouter(routes, withPreloading(PreloadAllModules)),
    // Hors ligne d'abord : il voit le résultat final, jeton et rafraîchissement compris.
    provideHttpClient(withInterceptors([offlineInterceptor, authInterceptor])),
    { provide: TokenStorage, useClass: CapacitorTokenStorage },
    // Avant le premier écran : thème enregistré et reprise de session.
    provideAppInitializer(() =>
      Promise.all([inject(ThemeService).init(), inject(AuthService).restore()]),
    ),
  ],
};
