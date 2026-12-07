import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { DayEntry, DayEntrySource, Mood } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';

/** Appels de l'API pour les humeurs du soir. */
@Injectable({ providedIn: 'root' })
export class DaysApi {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);

  range(from: string, to: string): Promise<DayEntry[]> {
    const params = new HttpParams().set('from', from).set('to', to);
    return firstValueFrom(this.http.get<DayEntry[]>(`${this.api}/days`, { params }));
  }

  async get(date: string): Promise<DayEntry | null> {
    return (await this.range(date, date))[0] ?? null;
  }

  put(
    date: string,
    mood: Mood,
    note?: string,
    source: DayEntrySource = 'manual',
  ): Promise<DayEntry> {
    return firstValueFrom(
      this.http.put<DayEntry>(`${this.api}/days/${date}`, {
        mood,
        source,
        ...(note ? { note } : {}),
      }),
    );
  }
}
