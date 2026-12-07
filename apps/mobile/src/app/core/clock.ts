import { Injectable } from '@angular/core';

/** Heure et fuseau du téléphone (remplaçable dans les tests). */
@Injectable({ providedIn: 'root' })
export class Clock {
  now(): Date {
    return new Date();
  }

  timeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris';
  }
}
