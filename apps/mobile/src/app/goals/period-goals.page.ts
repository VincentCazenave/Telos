import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { IonButton, IonContent, IonNote, IonRefresher, IonRefresherContent } from '@ionic/angular';
import {
  daysBetween,
  dayKeysIn,
  type Goal,
  type Progress,
  progressOf,
  shiftPeriodKey,
} from '@telos/shared';
import { errorMessage } from '../core/api-error';
import { formatPeriod } from '../core/format';
import { GoalsApi } from '../core/goals.api';
import { Today } from '../core/today';
import { FR } from '../i18n/fr';
import { AddButtonComponent } from '../ui/add-button.component';
import { PeriodNavComponent } from '../ui/period-nav.component';
import { ProgressBarComponent } from '../ui/progress-bar.component';
import { ProgressRingComponent } from '../ui/progress-ring.component';
import { GoalItemComponent } from './goal-item.component';
import { GoalSheet } from './goal-sheet.service';
import { currentPeriodKey } from './period-options';

/**
 * Écran Mois ou Année : objectifs de la période, progression,
 * et pour chacun l'avancement de ses sous-objectifs.
 */
@Component({
  selector: 'telos-period-goals',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonButton,
    IonContent,
    IonNote,
    IonRefresher,
    IonRefresherContent,
    GoalItemComponent,
    ProgressBarComponent,
    ProgressRingComponent,
    AddButtonComponent,
    PeriodNavComponent,
  ],
  templateUrl: './period-goals.page.html',
  styleUrl: '../pages/today/today.page.scss',
  styles: `
    :host {
      display: block;
      height: 100%;
    }
    .summary {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .goal-card {
      padding: 6px 12px 10px;
    }
    .sub-progress {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-left: 54px;
    }
    .sub-progress telos-progress-bar {
      flex: 1;
    }
    .goal-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-left: 46px;
    }
    .goal-actions ion-button {
      --padding-start: 8px;
      --padding-end: 8px;
      min-height: 44px;
      margin: 0;
    }
    .all-done {
      flex: 1;
      font-size: 13px;
      color: var(--telos-text-muted);
    }
  `,
})
export class PeriodGoalsPage {
  readonly horizon = input.required<'month' | 'year'>();

  private readonly api = inject(GoalsApi);
  private readonly sheet = inject(GoalSheet);
  private readonly today = inject(Today);

  protected readonly t = FR.goals;
  protected readonly key = signal('');
  /** Période affichée, lue par l'écran parent (bilan, humeurs). */
  readonly periodKey = this.key.asReadonly();
  protected readonly goals = signal<Goal[]>([]);
  protected readonly children = signal<Map<string, Progress>>(new Map());
  protected readonly error = signal<string | null>(null);
  protected readonly loaded = signal(false);

  protected readonly title = computed(() => formatPeriod(this.key(), this.horizon()));
  protected readonly progress = computed(() => progressOf(this.goals()));
  protected readonly isCurrent = computed(() => this.key() === this.today.key(this.horizon()));
  protected readonly daysLeft = computed(() => {
    if (!this.isCurrent()) return null;
    const days = dayKeysIn(this.key());
    const last = days[days.length - 1] ?? this.key();
    return daysBetween(this.today.key('day'), last);
  });

  ionViewWillEnter(): void {
    if (!this.key()) this.key.set(this.today.key(this.horizon()));
    void this.load();
  }

  protected shift(offset: number): void {
    this.key.update((k) => shiftPeriodKey(k, offset));
    void this.load();
  }

  protected async refresh(event: CustomEvent): Promise<void> {
    await this.load();
    await (event.target as HTMLIonRefresherElement).complete();
  }

  protected async add(): Promise<void> {
    const result = await this.sheet.open({
      horizon: this.horizon(),
      periodKey: this.key(),
      todayKey: this.today.key('day'),
    });
    if (result) await this.load();
  }

  protected async edit(goal: Goal): Promise<void> {
    const result = await this.sheet.open({
      goal,
      horizon: goal.horizon,
      periodKey: goal.periodKey,
      todayKey: this.today.key('day'),
    });
    if (result) await this.load();
  }

  /** « + étape » : un objectif de l'horizon du dessous, rattaché à celui-ci. */
  protected async addStep(goal: Goal): Promise<void> {
    const child = this.horizon() === 'year' ? 'month' : 'day';
    const todayKey = this.today.key('day');
    const result = await this.sheet.open({
      horizon: child,
      // Dans la période du parent : aujourd'hui (ou ce mois-ci) s'il y est, sinon son début.
      // La fiche ramène une période passée au présent.
      periodKey: currentPeriodKey(child, todayKey).startsWith(goal.periodKey)
        ? currentPeriodKey(child, todayKey)
        : `${goal.periodKey}-01`,
      todayKey,
      parentId: goal.id,
    });
    if (result) await this.load();
  }

  /** Toutes les étapes sont faites mais l'objectif n'est pas coché : on le propose. */
  protected allStepsDone(goal: Goal): boolean {
    const p = this.children().get(goal.id);
    return !goal.done && !!p && p.total > 0 && p.done === p.total;
  }

  protected async toggle(goal: Goal): Promise<void> {
    try {
      const updated = await this.api.update(goal.id, { done: !goal.done });
      this.goals.update((list) => list.map((g) => (g.id === updated.id ? updated : g)));
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  protected childProgress(goal: Goal): Progress | null {
    const p = this.children().get(goal.id);
    return p && p.total > 0 ? p : null;
  }

  private async load(): Promise<void> {
    const key = this.key();
    if (!key) return;
    try {
      const goals = await this.api.list(this.horizon(), key);
      if (key !== this.key()) return; // l'utilisateur a changé de période entre-temps
      this.goals.set(goals);
      const entries = await Promise.all(
        goals.map(async (g) => [g.id, progressOf(await this.api.children(g.id))] as const),
      );
      this.children.set(new Map(entries));
      this.error.set(null);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loaded.set(true);
    }
  }
}
