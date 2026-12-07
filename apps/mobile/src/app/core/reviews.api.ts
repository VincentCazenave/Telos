import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { MonthReview } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';

/** Appels de l'API pour les bilans du mois. */
@Injectable({ providedIn: 'root' })
export class ReviewsApi {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);

  /** Le bilan du mois, ou null s'il n'est pas encore écrit (404). */
  async get(month: string): Promise<MonthReview | null> {
    try {
      return await firstValueFrom(this.http.get<MonthReview>(`${this.api}/reviews/${month}`));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) return null;
      throw error;
    }
  }

  put(month: string, plus: string[], minus: string[]): Promise<MonthReview> {
    return firstValueFrom(
      this.http.put<MonthReview>(`${this.api}/reviews/${month}`, { plus, minus }),
    );
  }
}
