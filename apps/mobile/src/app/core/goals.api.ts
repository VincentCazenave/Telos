import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { DayGoalStats, Goal, Horizon, Progress } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';

export interface NewGoal {
  title: string;
  description?: string;
  horizon: Horizon;
  periodKey: string;
  parentId?: string;
  essential?: boolean;
}

export interface GoalChanges {
  title?: string;
  description?: string | null;
  done?: boolean;
  order?: number;
  periodKey?: string;
  parentId?: string | null;
  essential?: boolean;
}

/** Appels de l'API pour les objectifs. */
@Injectable({ providedIn: 'root' })
export class GoalsApi {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);

  list(horizon: Horizon, periodKey: string): Promise<Goal[]> {
    const params = new HttpParams().set('horizon', horizon).set('periodKey', periodKey);
    return firstValueFrom(this.http.get<Goal[]>(`${this.api}/goals`, { params }));
  }

  children(parentId: string): Promise<Goal[]> {
    const params = new HttpParams().set('parentId', parentId);
    return firstValueFrom(this.http.get<Goal[]>(`${this.api}/goals`, { params }));
  }

  create(goal: NewGoal): Promise<Goal> {
    return firstValueFrom(this.http.post<Goal>(`${this.api}/goals`, goal));
  }

  update(id: string, changes: GoalChanges): Promise<Goal> {
    return firstValueFrom(this.http.patch<Goal>(`${this.api}/goals/${id}`, changes));
  }

  remove(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.api}/goals/${id}`));
  }

  /** Objectifs du jour comptés par date, sur 366 jours au plus. */
  daily(from: string, to: string): Promise<DayGoalStats[]> {
    const params = new HttpParams().set('from', from).set('to', to);
    return firstValueFrom(this.http.get<DayGoalStats[]>(`${this.api}/goals/daily`, { params }));
  }

  progress(horizon: Horizon, periodKey: string): Promise<Progress> {
    const params = new HttpParams().set('horizon', horizon).set('periodKey', periodKey);
    return firstValueFrom(this.http.get<Progress>(`${this.api}/progress`, { params }));
  }
}
