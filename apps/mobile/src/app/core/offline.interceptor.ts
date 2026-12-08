import {
  HttpErrorResponse,
  type HttpEvent,
  type HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, type Observable, of, switchMap, tap, throwError } from 'rxjs';
import { API_URL } from './api';
import { isCacheable, isQueueable, type Mutation } from './offline-cache';
import { isNetworkError, OfflineStore, SKIP_OFFLINE } from './offline-store';

/**
 * Hors ligne : les lectures de l'API sont gardées et resservies sans réseau ;
 * les changements faits sans réseau sont appliqués tout de suite sur le téléphone
 * et envoyés plus tard, dans l'ordre.
 */
export const offlineInterceptor: HttpInterceptorFn = (
  req,
  next,
): Observable<HttpEvent<unknown>> => {
  const api = inject(API_URL);
  if (!req.url.startsWith(api) || req.context.get(SKIP_OFFLINE)) return next(req);
  const store = inject(OfflineStore);
  const path = req.urlWithParams.slice(api.length);
  const ok = (body: unknown): HttpResponse<unknown> =>
    new HttpResponse({ status: body === null ? 204 : 200, body, url: req.urlWithParams });

  if (req.method === 'GET') {
    if (!isCacheable(path)) return next(req);
    return from(store.beforeRead()).pipe(
      switchMap(() => next(req)),
      tap((event) => {
        if (event instanceof HttpResponse) void store.remember(path, event.body);
      }),
      catchError((error: unknown) => {
        if (!isNetworkError(error)) return throwError(() => error);
        const cached = store.recall(path);
        if (cached !== null) return of(ok(cached));
        // Bilan jamais ouvert : comme l'API, « pas encore de bilan », et l'app le préremplit.
        if (path.startsWith('/reviews/')) {
          return throwError(() => new HttpErrorResponse({ status: 404, url: req.urlWithParams }));
        }
        return throwError(() => error);
      }),
    );
  }

  const bare = req.url.slice(api.length);
  if (req.method === 'PATCH' && bare === '/me') {
    // Profil modifié : le profil gardé pour le hors ligne suit.
    return next(req).pipe(
      tap((event) => {
        if (event instanceof HttpResponse) void store.remember('/me', event.body);
      }),
    );
  }
  if (!isQueueable(req.method, bare)) return next(req);
  const mutation: Mutation = {
    method: req.method,
    path: bare,
    body: (req.body as Record<string, unknown> | null) ?? null,
  };
  const offline = (error: unknown): Observable<HttpEvent<unknown>> =>
    from(store.enqueue(mutation)).pipe(
      switchMap((result) => (result ? of(ok(result.response)) : throwError(() => error))),
    );

  // Des changements attendent déjà : celui-ci passe après eux, pour garder l'ordre.
  if (store.hasPending()) {
    return offline(new HttpErrorResponse({ status: 0, url: req.urlWithParams }));
  }
  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse) void store.applyServer(mutation, event.body);
    }),
    catchError((error: unknown) =>
      isNetworkError(error) ? offline(error) : throwError(() => error),
    ),
  );
};
