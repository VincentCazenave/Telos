import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { ModalController } from '@ionic/angular';
import {
  type Correlations,
  type CorrelationsAvailability,
  computeCorrelations,
  correlationsAvailability,
  shiftPeriodKey,
} from '@telos/shared';
import { AuthService } from '../core/auth.service';
import { DaysApi } from '../core/days.api';
import { GoalsApi } from '../core/goals.api';
import { Today } from '../core/today';
import { UnlockDialogComponent } from './unlock-dialog.component';

export interface CorrelationsView {
  availability: CorrelationsAvailability;
  correlations: Correlations;
}

/** Les 12 derniers mois : la plage maximale acceptée par l'API. */
const RANGE_DAYS = 365;
const SEEN_KEY = 'telos.correlationsUnlockSeen';

/** Corrélations humeur / objectifs : calcul sur le téléphone, pop-up de déblocage. */
@Injectable({ providedIn: 'root' })
export class CorrelationsService {
  private readonly days = inject(DaysApi);
  private readonly goals = inject(GoalsApi);
  private readonly today = inject(Today);
  private readonly modals = inject(ModalController);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private checking = false;

  async load(): Promise<CorrelationsView> {
    const to = this.today.key('day');
    const from = shiftPeriodKey(to, -RANGE_DAYS);
    const [entries, stats] = await Promise.all([
      this.days.range(from, to),
      this.goals.daily(from, to),
    ]);
    return {
      availability: correlationsAvailability(entries[0]?.date ?? null, to),
      correlations: computeCorrelations(entries, stats),
    };
  }

  /**
   * Montre une seule fois « Tu as débloqué tes corrélations » quand les 60 jours
   * sont atteints. Silencieux en cas d'erreur réseau : on réessaiera plus tard.
   */
  async checkUnlock(): Promise<void> {
    if (this.checking) return;
    this.checking = true;
    try {
      const userId = this.auth.user()?.id;
      if (!userId) return;
      // Par compte : un autre compte sur le même téléphone aura sa propre pop-up.
      const key = `${SEEN_KEY}.${userId}`;
      if ((await Preferences.get({ key })).value) return;
      const to = this.today.key('day');
      const entries = await this.days.range(shiftPeriodKey(to, -RANGE_DAYS), to);
      if (!correlationsAvailability(entries[0]?.date ?? null, to).unlocked) return;
      await Preferences.set({ key, value: to });
      const modal = await this.modals.create({
        component: UnlockDialogComponent,
        cssClass: 'telos-dialog',
      });
      await modal.present();
      const { role } = await modal.onWillDismiss();
      if (role === 'open') await this.router.navigateByUrl('/tabs/annee/correlations');
    } catch {
      // réseau indisponible : nouvelle tentative au prochain passage
    } finally {
      this.checking = false;
    }
  }
}
