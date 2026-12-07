import { computed, inject, Injectable } from '@angular/core';
import { type Horizon, nextPeriodKey, periodKeyFor } from '@telos/shared';
import { AuthService } from './auth.service';
import { Clock } from './clock';

/** « Aujourd'hui » dans le fuseau de l'utilisateur, calculé côté client. */
@Injectable({ providedIn: 'root' })
export class Today {
  private readonly clock = inject(Clock);
  private readonly auth = inject(AuthService);
  private readonly timeZone = computed(() => this.auth.user()?.timezone ?? this.clock.timeZone());

  key(horizon: Horizon = 'day'): string {
    return periodKeyFor(horizon, this.clock.now(), this.timeZone());
  }

  tomorrow(): string {
    return nextPeriodKey(this.key('day'));
  }
}
