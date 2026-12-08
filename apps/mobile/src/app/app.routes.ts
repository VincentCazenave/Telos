import type { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tabs/aujourdhui' },
  {
    path: 'bienvenue',
    canActivate: [guestGuard],
    loadComponent: () => import('./onboarding/onboarding.page').then((m) => m.OnboardingPage),
  },
  {
    path: 'connexion',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'mot-de-passe-oublie',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/forgot-password.page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: 'legal/:doc',
    loadComponent: () => import('./legal/legal.page').then((m) => m.LegalPage),
  },
  {
    path: 'wrap/:year',
    canActivate: [authGuard],
    loadComponent: () => import('./wrap/wrap.page').then((m) => m.WrapPage),
  },
  {
    path: 'tabs',
    canActivate: [authGuard],
    loadComponent: () => import('./tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'aujourdhui',
        loadComponent: () => import('./pages/today/today.page').then((m) => m.TodayPage),
      },
      {
        path: 'mois',
        loadComponent: () => import('./pages/month/month.page').then((m) => m.MonthPage),
      },
      {
        path: 'mois/bilan/:month',
        loadComponent: () => import('./review/review.page').then((m) => m.ReviewPage),
      },
      {
        path: 'annee',
        loadComponent: () => import('./pages/year/year.page').then((m) => m.YearPage),
      },
      {
        path: 'annee/humeurs',
        loadComponent: () => import('./moods/mood-year.page').then((m) => m.MoodYearPage),
      },
      {
        path: 'annee/correlations',
        loadComponent: () => import('./insights/correlations.page').then((m) => m.CorrelationsPage),
      },
      {
        path: 'profil',
        loadComponent: () => import('./pages/profile/profile.page').then((m) => m.ProfilePage),
      },
      { path: '', pathMatch: 'full', redirectTo: 'aujourdhui' },
    ],
  },
  { path: '**', redirectTo: 'tabs/aujourdhui' },
];
