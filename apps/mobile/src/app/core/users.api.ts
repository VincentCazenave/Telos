import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { AccountExport, User } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';

export type ProfileChanges = Partial<
  Pick<User, 'name' | 'companion' | 'theme' | 'reminders' | 'timezone'>
>;

/** Profil de l'utilisateur connecté (/me). */
@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);

  update(changes: ProfileChanges): Promise<User> {
    return firstValueFrom(this.http.patch<User>(`${this.api}/me`, changes));
  }

  /** Toutes les données du compte (droit d'accès RGPD). */
  export(): Promise<AccountExport> {
    return firstValueFrom(this.http.get<AccountExport>(`${this.api}/me/export`));
  }

  /** Supprime le compte et toutes ses données, côté serveur. */
  remove(): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.api}/me`));
  }
}
