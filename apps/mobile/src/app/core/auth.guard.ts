import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Écrans réservés aux utilisateurs connectés. Un nouveau venu commence par l'onboarding. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/bienvenue']);

/** Écrans de connexion : un utilisateur connecté va directement à Aujourd'hui. */
export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/tabs/aujourdhui']);
