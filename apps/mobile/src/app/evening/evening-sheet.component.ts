import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  type OnInit,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonContent, IonNote, IonTextarea, ModalController } from '@ionic/angular';
import { type DayEntry, type Goal, LIMITS, type Mood, nextPeriodKey } from '@telos/shared';
import { COMPANION_INFO } from '../companions/companions';
import { SpeechBubbleComponent } from '../companions/speech-bubble.component';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { DaysApi } from '../core/days.api';
import { GoalsApi } from '../core/goals.api';
import { GoalItemComponent } from '../goals/goal-item.component';
import { GoalSheet } from '../goals/goal-sheet.service';
import { FR } from '../i18n/fr';
import { MoodPickerComponent } from '../ui/mood-picker.component';

export interface EveningSheetData {
  /** Jour noté ('YYYY-MM-DD'). */
  date: string;
}

/** Saisie du soir en 30 secondes : humeur, note, objectifs de demain. */
@Component({
  selector: 'telos-evening-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IonContent,
    IonButton,
    IonTextarea,
    IonNote,
    SpeechBubbleComponent,
    MoodPickerComponent,
    GoalItemComponent,
  ],
  template: `
    <ion-content class="sheet">
      <div class="handle" aria-hidden="true"></div>
      <h2 class="visually-hidden">{{ t.title }}</h2>
      @if (companion(); as c) {
        <telos-speech-bubble
          [companion]="c.id"
          [text]="mood() ? c.texts.moodReplies[mood()! - 1]! : c.texts.eveningPrompt"
          [mood]="mood() ?? 4"
          [size]="52"
        />
        <section class="group">
          <h3 class="label">{{ t.mood }}</h3>
          <telos-mood-picker [companion]="c.id" [(value)]="mood" />
        </section>
      }
      <ion-textarea
        class="field"
        labelPlacement="stacked"
        [label]="t.note"
        [autoGrow]="true"
        [rows]="2"
        [maxlength]="noteMax"
        [counter]="true"
        [ngModel]="note()"
        (ngModelChange)="note.set($event ?? '')"
      />
      @if (todayGoals().length) {
        <section class="group">
          <h3 class="label">{{ t.today(todayDone(), todayGoals().length) }}</h3>
          @for (g of todayGoals(); track g.id) {
            <telos-goal-item [goal]="g" (toggled)="toggleToday($event)" (opened)="edit($event)" />
          }
        </section>
      }
      <section class="group">
        <div class="row">
          <h3 class="label">{{ t.tomorrow }}</h3>
          <ion-button fill="clear" size="small" (click)="addTomorrow()">{{ t.add }}</ion-button>
        </div>
        @for (g of tomorrowGoals(); track g.id) {
          <telos-goal-item [goal]="g" (toggled)="toggle($event)" (opened)="edit($event)" />
        }
      </section>
      @if (error()) {
        <ion-note color="danger" role="alert">{{ error() }}</ion-note>
      }
      <ion-button expand="block" [disabled]="busy()" (click)="save()">{{ t.save }}</ion-button>
    </ion-content>
  `,
  styleUrl: '../goals/goal-sheet.component.scss',
  styles: `
    .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    h3.label {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: var(--telos-text);
    }
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
  `,
})
export class EveningSheetComponent implements OnInit {
  data!: EveningSheetData;

  private readonly days = inject(DaysApi);
  private readonly goals = inject(GoalsApi);
  private readonly sheet = inject(GoalSheet);
  private readonly modals = inject(ModalController);
  private readonly auth = inject(AuthService);

  protected readonly t = FR.evening;
  protected readonly noteMax = LIMITS.dayNoteMax;
  protected readonly mood = signal<Mood | null>(null);
  protected readonly note = signal('');
  protected readonly tomorrowGoals = signal<Goal[]>([]);
  /** Objectifs du jour noté, pour cocher ce qui a été fait. */
  protected readonly todayGoals = signal<Goal[]>([]);
  protected readonly todayDone = computed(() => this.todayGoals().filter((g) => g.done).length);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly companion = computed(() => {
    const user = this.auth.user();
    return user ? COMPANION_INFO[user.companion] : null;
  });

  ngOnInit(): void {
    void this.load();
  }

  protected async addTomorrow(): Promise<void> {
    const result = await this.sheet.open({
      horizon: 'day',
      periodKey: nextPeriodKey(this.data.date),
      todayKey: this.data.date,
    });
    if (result?.role === 'saved' && result.goal.periodKey === nextPeriodKey(this.data.date)) {
      this.tomorrowGoals.update((list) => [...list, result.goal]);
    }
  }

  protected async edit(goal: Goal): Promise<void> {
    const result = await this.sheet.open({
      goal,
      horizon: 'day',
      periodKey: goal.periodKey,
      todayKey: this.data.date,
    });
    // L'objectif a pu changer de jour : on recharge les deux listes.
    if (result) await this.loadGoals();
  }

  protected async toggleToday(goal: Goal): Promise<void> {
    try {
      const updated = await this.goals.update(goal.id, { done: !goal.done });
      this.todayGoals.update((l) => l.map((g) => (g.id === updated.id ? updated : g)));
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  protected async toggle(goal: Goal): Promise<void> {
    const updated = await this.goals.update(goal.id, { done: !goal.done });
    this.tomorrowGoals.update((l) => l.map((g) => (g.id === updated.id ? updated : g)));
  }

  protected async save(): Promise<void> {
    const mood = this.mood();
    if (!mood) {
      this.error.set(this.t.pickMood);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const entry: DayEntry = await this.days.put(
        this.data.date,
        mood,
        this.note().trim() || undefined,
      );
      await this.modals.dismiss(entry, 'saved');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private async load(): Promise<void> {
    try {
      const [entry] = await Promise.all([this.days.get(this.data.date), this.loadGoals()]);
      if (entry) {
        this.mood.set(entry.mood);
        this.note.set(entry.note ?? '');
      }
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  private async loadGoals(): Promise<void> {
    const [today, tomorrow] = await Promise.all([
      this.goals.list('day', this.data.date),
      this.goals.list('day', nextPeriodKey(this.data.date)),
    ]);
    this.todayGoals.set(today);
    this.tomorrowGoals.set(tomorrow);
  }
}
