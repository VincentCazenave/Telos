import {
  HttpErrorResponse,
  type HttpEvent,
  type HttpHandlerFn,
  type HttpInterceptorFn,
  type HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, type Observable, switchMap, throwError } from 'rxjs';
import { API_URL } from './api';
import { AuthService, SessionExpiredError } from './auth.service';

const withToken = (req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> =>
  token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

/**
 * Ajoute le jeton d'accès aux appels de l'API. Sur une 401, rafraîchit la session
 * une fois puis rejoue la requête ; si la session est perdue, renvoie à la connexion.
 */
export const authInterceptor: HttpInterceptorFn = (req, next): Observable<HttpEvent<unknown>> => {
  const api = inject(API_URL);
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!req.url.startsWith(api) || req.url.startsWith(`${api}/auth/`)) return next(req);

  const retry = (next: HttpHandlerFn): Observable<HttpEvent<unknown>> =>
    from(auth.refreshAccessToken()).pipe(
      switchMap((token) => next(withToken(req, token))),
      catchError((error: unknown) => {
        if (error instanceof SessionExpiredError) {
          void auth.clear().then(() => router.navigateByUrl('/connexion'));
        }
        return throwError(() => error);
      }),
    );

  if (!auth.token) return retry(next);

  return next(withToken(req, auth.token)).pipe(
    catchError((error: unknown) =>
      error instanceof HttpErrorResponse && error.status === 401
        ? retry(next)
        : throwError(() => error),
    ),
  );
};
