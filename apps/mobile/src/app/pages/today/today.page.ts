import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonNote, IonRefresher, IonRefresherContent } from '@ionic/angular';
import { type DayEntry, type Goal, LIMITS, MOOD_LABELS, progressOf } from '@telos/shared';
import { CompanionComponent } from '../../companions/companion.component';
import { COMPANION_INFO } from '../../companions/companions';
import { errorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { DaysApi } from '../../core/days.api';
import { formatPeriod } from '../../core/format';
import { GoalsApi } from '../../core/goals.api';
import { Reminders } from '../../core/reminders';
import { Today } from '../../core/today';
import { EveningSheet } from '../../evening/evening-sheet.service';
import { GoalItemComponent } from '../../goals/goal-item.component';
import { GoalSheet } from '../../goals/goal-sheet.service';
import { CorrelationsService } from '../../insights/correlations.service';
import { FR } from '../../i18n/fr';
import { AddButtonComponent } from '../../ui/add-button.component';
import { ProgressBarComponent } from '../../ui/progress-bar.component';

@Component({
  selector: 'telos-today',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent,
    IonNote,
    IonRefresher,
    IonRefresherContent,
    CompanionComponent,
    GoalItemComponent,
    ProgressBarComponent,
    AddButtonComponent,
  ],
  templateUrl: './today.page.html',
  styleUrl: './today.page.scss',
})
export class TodayPage {
  private readonly auth = inject(AuthService);
  private readonly goalsApi = inject(GoalsApi);
  private readonly daysApi = inject(DaysApi);
  private readonly sheet = inject(GoalSheet);
  private readonly evening = inject(EveningSheet);
  private readonly today = inject(Today);
  private readonly correlations = inject(CorrelationsService);
  private readonly reminders = inject(Reminders);
  private tomorrowGoals: Goal[] = [];
  private readonly avatar = viewChild(CompanionComponent);

  protected readonly t = FR.goals;
  protected readonly notice = signal(
    (inject(Router).getCurrentNavigation()?.extras.state?.['notice'] as string | undefined) ?? null,
  );
  protected readonly dayKey = signal(this.today.key('day'));
  protected readonly goals = signal<Goal[]>([]);
  protected readonly monthGoals = signal<Goal[]>([]);
  protected readonly parents = signal<Map<string, Goal>>(new Map());
  protected readonly entry = signal<DayEntry | null>(null);
  protected readonly tomorrowCount = signal(0);
  protected readonly loaded = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly user = this.auth.user;
  protected readonly companion = computed(() => {
    const user = this.user();
    return user ? COMPANION_INFO[user.companion] : null;
  });
  protected readonly progress = computed(() => progressOf(this.goals()));
  protected readonly monthProgress = computed(() => progressOf(this.monthGoals()));
  protected readonly full = computed(() => this.goals().length >= LIMITS.dailyGoalsMax);
  protected readonly dateLabel = computed(() => formatPeriod(this.dayKey(), 'day'));
  protected readonly moodLabel = computed(() => {
    const e = this.entry();
    return e ? this.t.moodDone(MOOD_LABELS[e.mood]) : this.t.moodTodo;
  });
  /** Ce que dit le compagnon, selon la journée. */
  protected readonly line = computed(() => {
    const c = this.companion();
    if (!c) return '';
    // Une fois la soirée notée, le compagnon réagit à l'humeur.
    const entry = this.entry();
    if (entry) return c.texts.moodReplies[entry.mood - 1] ?? c.texts.greeting;
    const p = this.progress();
    if (p.total === 0) return c.texts.firstDay;
    if (p.done === p.total) return c.texts.allDone;
    if (p.total > LIMITS.dailyGoalsWarningThreshold) return c.texts.tooManyGoals;
    return c.texts.greeting;
  });
  protected readonly companionMood = computed(() => {
    const entry = this.entry();
    if (entry) return entry.mood;
    const p = this.progress();
    return p.total > 0 && p.done === p.total ? 5 : 4;
  });

  constructor() {
    void this.load();
  }

  /**
   * Retour sur l'onglet : la date a pu changer (minuit) et les objectifs ont pu
   * bouger dans les onglets Mois ou Année. Le premier affichage est déjà chargé.
   */
  ionViewWillEnter(): void {
    const key = this.today.key('day');
    const dayChanged = key !== this.dayKey();
    if (dayChanged) this.dayKey.set(key);
    if (dayChanged || this.loaded()) void this.load();
  }

  protected async refresh(event: CustomEvent): Promise<void> {
    await this.load();
    await (event.target as HTMLIonRefresherElement).complete();
  }

  protected async toggle(goal: Goal): Promise<void> {
    // Mise à jour immédiate, annulée si l'API refuse.
    const replace = (next: Goal): void => {
      const swap = (list: Goal[]): Goal[] => list.map((g) => (g.id === next.id ? next : g));
      this.goals.update(swap);
      this.monthGoals.update(swap);
    };
    const flip = (done: boolean): void => replace({ ...goal, done });
    flip(!goal.done);
    if (!goal.done) this.avatar()?.cheer();
    try {
      replace(await this.goalsApi.update(goal.id, { done: !goal.done }));
      if (goal.essential) void this.syncReminders();
    } catch (error) {
      flip(goal.done);
      this.error.set(errorMessage(error));
    }
  }

  protected async add(): Promise<void> {
    const result = await this.sheet.open({
      horizon: 'day',
      periodKey: this.dayKey(),
      todayKey: this.dayKey(),
    });
    if (result) await this.load();
  }

  protected async edit(goal: Goal): Promise<void> {
    const result = await this.sheet.open({
      goal,
      horizon: goal.horizon,
      periodKey: goal.periodKey,
      todayKey: this.dayKey(),
    });
    if (result) await this.load();
  }

  protected async openEvening(): Promise<void> {
    const entry = await this.evening.open(this.dayKey());
    if (entry) this.entry.set(entry);
    await this.load();
  }

  protected subtitle(goal: Goal): string | null {
    const parent = goal.parentId ? this.parents().get(goal.parentId) : undefined;
    return parent ? `${this.t.parentPrefix[goal.horizon]} : ${parent.title}` : null;
  }

  /** Le rappel de 18 h cite l'essentiel encore à faire (aujourd'hui et demain). */
  private async syncReminders(): Promise<void> {
    const user = this.user();
    if (!user) return;
    const open = (list: Goal[]): string[] =>
      list.filter((g) => g.essential && !g.done).map((g) => g.title);
    await this.reminders.sync(user, {
      [this.dayKey()]: open(this.goals()),
      [this.today.tomorrow()]: open(this.tomorrowGoals),
    });
  }

  private async load(): Promise<void> {
    const day = this.dayKey();
    const month = day.slice(0, 7);
    const year = day.slice(0, 4);
    try {
      const [goals, monthGoals, yearGoals, entry, tomorrow] = await Promise.all([
        this.goalsApi.list('day', day),
        this.goalsApi.list('month', month),
        this.goalsApi.list('year', year),
        this.daysApi.get(day),
        this.goalsApi.list('day', this.today.tomorrow()),
      ]);
      this.goals.set(goals);
      this.monthGoals.set(monthGoals);
      this.parents.set(new Map([...monthGoals, ...yearGoals].map((g) => [g.id, g])));
      this.entry.set(entry);
      this.tomorrowCount.set(tomorrow.length);
      this.tomorrowGoals = tomorrow;
      void this.syncReminders();
      this.error.set(null);
      void this.correlations.checkUnlock();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loaded.set(true);
    }
  }
}
