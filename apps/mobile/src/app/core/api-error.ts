import { HttpErrorResponse } from '@angular/common/http';
import type { ApiError } from '@telos/shared';
import { FR } from '../i18n/fr';

/** Message lisible pour l'utilisateur, à partir d'une erreur HTTP de l'API. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return FR.errors.network;
    const body = error.error as Partial<ApiError> | null;
    const message = body?.message;
    if (Array.isArray(message) && message.length > 0) return message.join('\n');
    if (typeof message === 'string' && error.status < 500) return message;
  }
  return FR.errors.unknown;
}
