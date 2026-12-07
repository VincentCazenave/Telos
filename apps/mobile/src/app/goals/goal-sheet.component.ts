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
  IonDatetime,
  IonInput,
  IonLabel,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonToggle,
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
import { formatPeriod } from '../core/format';
import { Today } from '../core/today';
import { COMPANION_INFO } from '../companions/companions';
import { SpeechBubbleComponent } from '../companions/speech-bubble.component';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { GoalsApi } from '../core/goals.api';
import { FR } from '../i18n/fr';
import {
  clampToPresent,
  currentPeriodKey,
  type DayChoice,
  dayChoiceOf,
  isPastPeriod,
  upcomingPeriods,
} from './period-options';

export interface GoalSheetData {
  /** Objectif à modifier ; absent pour une création. */
  goal?: Goal;
  /** Horizon et période proposés à la création. */
  horizon: Horizon;
  periodKey: string;
  /** Aujourd'hui (clé de jour), pour le choix « Aujourd'hui / Demain ». */
  todayKey: string;
  /** Parent proposé à la création (bouton « + étape » d'un objectif). */
  parentId?: string;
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
    IonDatetime,
    IonInput,
    IonLabel,
    IonNote,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    IonToggle,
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
  private readonly today = inject(Today);
  /** Vrai aujourd'hui (et non le jour affiché), pour interdire le passé. */
  protected readonly realToday = this.today.key('day');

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
  protected readonly essential = signal(false);
  protected readonly essentialMax = LIMITS.essentialMax;
  protected readonly parents = signal<Goal[]>([]);
  /** Vrai dès que l'utilisateur a choisi lui-même (même « Aucun ») : on ne présélectionne plus. */
  private parentTouched = false;
  protected readonly dayCount = signal(0);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly editing = computed(() => !!this.data?.goal);
  protected readonly parentHorizon = computed(() => PARENT_HORIZON[this.horizon()]);
  /** Choix rapide du jour ; « Autre date » ouvre le calendrier. */
  protected readonly pickOtherDay = signal(false);
  protected readonly dayChoice = computed<DayChoice>(() =>
    this.pickOtherDay() ? 'other' : dayChoiceOf(this.periodKey(), this.realToday),
  );
  /** Mois ou années proposés, à partir de la période en cours. */
  protected readonly periodOptions = computed(() => {
    const horizon = this.horizon();
    if (horizon === 'day') return [];
    const keys = upcomingPeriods(horizon, this.realToday, this.periodKey());
    // Un objectif déjà passé garde sa période affichée, sans pouvoir la choisir.
    const current = this.periodKey();
    return keys.includes(current) ? keys : [current, ...keys];
  });
  protected readonly periodPast = computed(() =>
    isPastPeriod(this.periodKey(), this.horizon(), this.realToday),
  );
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
    // À la création, jamais dans le passé (ex. « Ajouter » depuis le mois dernier).
    const horizon = goal?.horizon ?? this.data.horizon;
    this.periodKey.set(
      goal?.periodKey ?? clampToPresent(this.data.periodKey, horizon, this.realToday),
    );
    this.title.set(goal?.title ?? '');
    this.description.set(goal?.description ?? '');
    this.essential.set(goal?.essential ?? false);
    this.parentId.set(goal?.parentId ?? this.data.parentId ?? '');
  }

  protected setHorizon(value: unknown): void {
    if (!isHorizon(value) || this.editing()) return;
    this.horizon.set(value);
    // Période correspondante : celle qui contient « aujourd'hui ».
    this.periodKey.set(currentPeriodKey(value, this.realToday));
    this.pickOtherDay.set(false);
    this.parentId.set('');
  }

  /** Aujourd'hui, demain ou « Autre date » (affiche le calendrier). */
  protected setDayChoice(value: unknown): void {
    if (value === 'other') {
      this.pickOtherDay.set(true);
      return;
    }
    this.pickOtherDay.set(false);
    this.setPeriod(value === 'tomorrow' ? nextPeriodKey(this.realToday) : this.realToday);
  }

  /** Date choisie dans le calendrier (ion-datetime renvoie 'YYYY-MM-DD' ou un ISO complet). */
  protected setDate(value: unknown): void {
    if (typeof value !== 'string') return;
    this.setPeriod(value.slice(0, 10));
  }

  protected setPeriod(value: unknown): void {
    if (typeof value !== 'string' || !value || value === this.periodKey()) return;
    if (isPastPeriod(value, this.horizon(), this.realToday)) return;
    // Le parent n'est gardé que s'il reste dans la même période parente.
    if (parentPeriodKey(value) !== parentPeriodKey(this.periodKey())) this.parentId.set('');
    this.periodKey.set(value);
  }

  protected chooseParent(value: unknown): void {
    this.parentTouched = true;
    this.parentId.set(typeof value === 'string' ? value : '');
  }

  protected isPast(key: string): boolean {
    return isPastPeriod(key, this.horizon(), this.realToday);
  }

  protected periodLabel(key: string): string {
    return formatPeriod(key, this.horizon());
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
            essential: this.essential(),
            ...(this.periodKey() !== this.data.goal.periodKey
              ? { periodKey: this.periodKey() }
              : {}),
          })
        : await this.api.create({
            title,
            ...(description ? { description } : {}),
            horizon: this.horizon(),
            periodKey: this.periodKey(),
            ...(this.parentId() ? { parentId: this.parentId() } : {}),
            ...(this.essential() ? { essential: true } : {}),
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
      // Un seul parent possible : on le propose d'office à la création.
      if (!this.editing() && !this.parentTouched && !this.parentId() && parents.length === 1) {
        this.parentId.set(parents[0]!.id);
      }
    } catch {
      this.parents.set([]);
    }
  }
}
