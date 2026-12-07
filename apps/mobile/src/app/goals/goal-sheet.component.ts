import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  type OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AlertController,
  IonButton,
  IonContent,
  IonInput,
  IonLabel,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  ModalController,
} from '@ionic/angular';
import {
  dailyGoalsStatus,
  type Goal,
  type Horizon,
  HORIZONS,
  isHorizon,
  LIMITS,
  nextPeriodKey,
  PARENT_HORIZON,
  parentPeriodKey,
} from '@telos/shared';
import { COMPANION_INFO } from '../companions/companions';
import { SpeechBubbleComponent } from '../companions/speech-bubble.component';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { GoalsApi } from '../core/goals.api';
import { FR } from '../i18n/fr';

export interface GoalSheetData {
  /** Objectif à modifier ; absent pour une création. */
  goal?: Goal;
  /** Horizon et période proposés à la création. */
  horizon: Horizon;
  periodKey: string;
  /** Aujourd'hui (clé de jour), pour le choix « Aujourd'hui / Demain ». */
  todayKey: string;
}

export type GoalSheetResult = { role: 'saved'; goal: Goal } | { role: 'deleted'; id: string };

/** Création et modification d'un objectif, en bottom sheet. */
@Component({
  selector: 'telos-goal-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IonContent,
    IonButton,
    IonInput,
    IonLabel,
    IonNote,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    SpeechBubbleComponent,
  ],
  templateUrl: './goal-sheet.component.html',
  styleUrl: './goal-sheet.component.scss',
})
export class GoalSheetComponent implements OnInit {
  /** Fourni par ModalController (componentProps). */
  data!: GoalSheetData;

  private readonly api = inject(GoalsApi);
  private readonly modals = inject(ModalController);
  private readonly alerts = inject(AlertController);
  private readonly auth = inject(AuthService);

  protected readonly t = FR.goals;
  /** Du plus proche au plus lointain, comme dans la maquette. */
  protected readonly horizons = [...HORIZONS].reverse();
  protected readonly titleMax = LIMITS.goalTitleMax;
  protected readonly descriptionMax = LIMITS.goalDescriptionMax;

  protected readonly horizon = signal<Horizon>('day');
  protected readonly periodKey = signal('');
  protected readonly title = signal('');
  protected readonly description = signal('');
  protected readonly parentId = signal<string>('');
  protected readonly parents = signal<Goal[]>([]);
  protected readonly dayCount = signal(0);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly editing = computed(() => !!this.data?.goal);
  protected readonly parentHorizon = computed(() => PARENT_HORIZON[this.horizon()]);
  protected readonly isToday = computed(() => this.periodKey() === this.data.todayKey);
  protected readonly status = computed(() =>
    this.horizon() === 'day' ? dailyGoalsStatus(this.dayCount() + (this.editing() ? 0 : 1)) : 'ok',
  );
  protected readonly full = computed(
    () => !this.editing() && this.horizon() === 'day' && this.dayCount() >= LIMITS.dailyGoalsMax,
  );
  protected readonly companion = computed(() => {
    const user = this.auth.user();
    return user ? COMPANION_INFO[user.companion] : null;
  });

  constructor() {
    // Recharge les parents possibles quand l'horizon ou la période change.
    effect(() => {
      void this.loadContext(this.horizon(), this.periodKey());
    });
  }

  ngOnInit(): void {
    const goal = this.data.goal;
    this.horizon.set(goal?.horizon ?? this.data.horizon);
    this.periodKey.set(goal?.periodKey ?? this.data.periodKey);
    this.title.set(goal?.title ?? '');
    this.description.set(goal?.description ?? '');
    this.parentId.set(goal?.parentId ?? '');
  }

  protected setHorizon(value: unknown): void {
    if (!isHorizon(value) || this.editing()) return;
    this.horizon.set(value);
    // Période correspondante : celle qui contient « aujourd'hui ».
    const today = this.data.todayKey;
    this.periodKey.set(
      value === 'day' ? today : value === 'month' ? today.slice(0, 7) : today.slice(0, 4),
    );
    this.parentId.set('');
  }

  protected setWhen(value: unknown): void {
    const key = value === 'tomorrow' ? nextPeriodKey(this.data.todayKey) : this.data.todayKey;
    if (key !== this.periodKey()) {
      this.periodKey.set(key);
      this.parentId.set('');
    }
  }

  protected async save(): Promise<void> {
    const title = this.title().trim();
    if (!title) {
      this.error.set('Le titre est obligatoire');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const description = this.description().trim();
      const goal = this.data.goal
        ? await this.api.update(this.data.goal.id, {
            title,
            description: description || null,
            parentId: this.parentId() || null,
          })
        : await this.api.create({
            title,
            ...(description ? { description } : {}),
            horizon: this.horizon(),
            periodKey: this.periodKey(),
            ...(this.parentId() ? { parentId: this.parentId() } : {}),
          });
      await this.modals.dismiss({ role: 'saved', goal } satisfies GoalSheetResult, 'saved');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async postpone(): Promise<void> {
    const goal = this.data.goal;
    if (!goal) return;
    this.busy.set(true);
    try {
      const moved = await this.api.update(goal.id, {
        periodKey: nextPeriodKey(goal.periodKey),
        done: false,
      });
      await this.modals.dismiss({ role: 'saved', goal: moved } satisfies GoalSheetResult, 'saved');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const goal = this.data.goal;
    if (!goal) return;
    const alert = await this.alerts.create({
      message: this.t.deleteConfirm,
      buttons: [
        { text: this.t.cancel, role: 'cancel' },
        { text: this.t.delete, role: 'destructive' },
      ],
    });
    await alert.present();
    if ((await alert.onDidDismiss()).role !== 'destructive') return;
    try {
      await this.api.remove(goal.id);
      await this.modals.dismiss(
        { role: 'deleted', id: goal.id } satisfies GoalSheetResult,
        'deleted',
      );
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  protected cancel(): void {
    void this.modals.dismiss(null, 'cancel');
  }

  protected parentLabel(goal: Goal): string {
    return goal.title;
  }

  private async loadContext(horizon: Horizon, periodKey: string): Promise<void> {
    if (!periodKey) return;
    const parentHorizon = PARENT_HORIZON[horizon];
    const parentKey = parentPeriodKey(periodKey);
    try {
      const [parents, sameDay] = await Promise.all([
        parentHorizon && parentKey ? this.api.list(parentHorizon, parentKey) : Promise.resolve([]),
        horizon === 'day' ? this.api.list('day', periodKey) : Promise.resolve([]),
      ]);
      this.parents.set(parents);
      this.dayCount.set(sameDay.length);
    } catch {
      this.parents.set([]);
    }
  }
}
