import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { YearData } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';

/** Données brutes d'une année pour le wrap annuel. */
@Injectable({ providedIn: 'root' })
export class WrapApi {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);

  year(year: string): Promise<YearData> {
    return firstValueFrom(this.http.get<YearData>(`${this.api}/wrap/${year}`));
  }
}
