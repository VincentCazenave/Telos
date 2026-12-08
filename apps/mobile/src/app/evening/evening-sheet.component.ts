import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  type OnDestroy,
  type OnInit,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonNote,
  IonSpinner,
  IonTextarea,
  ModalController,
} from '@ionic/angular';
import {
  type DayEntry,
  type DayEntrySource,
  type Goal,
  LIMITS,
  type Mood,
  nextPeriodKey,
} from '@telos/shared';
import { addIcons } from 'ionicons';
import { lockClosedOutline, micOutline, stopCircleOutline } from 'ionicons/icons';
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
import { VoiceApi } from '../core/voice.api';
import { MicrophoneDeniedError, VoiceRecorder } from '../voice/voice-recorder';
import { clock, voiceSummary } from '../voice/voice-summary';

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
    IonIcon,
    IonSpinner,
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
        @if (voiceOn()) {
          <section class="voice" aria-live="polite">
            @switch (voiceState()) {
              @case ('recording') {
                <ion-button expand="block" class="rec" (click)="stopVoice()">
                  <ion-icon slot="start" name="stop-circle-outline" aria-hidden="true" />
                  {{ v.stop }}
                </ion-button>
                <p class="voice-hint">{{ v.recording(elapsed(), maxClock) }}</p>
              }
              @case ('thinking') {
                <p class="voice-hint"><ion-spinner name="dots" /> {{ v.thinking }}</p>
              }
              @default {
                @if (!voicePremium()) {
                  <ion-button expand="block" fill="outline" disabled class="locked">
                    <ion-icon slot="start" name="lock-closed-outline" aria-hidden="true" />
                    {{ v.premium }}
                  </ion-button>
                  <p class="voice-hint">{{ v.premiumHint }}</p>
                } @else {
                  <ion-button
                    expand="block"
                    fill="outline"
                    [disabled]="voiceRemaining() === 0"
                    (click)="startVoice()"
                  >
                    <ion-icon slot="start" name="mic-outline" aria-hidden="true" />
                    {{ v.cta }}
                  </ion-button>
                  @if (voiceMessage(); as message) {
                    <p class="voice-hint">{{ message }}</p>
                  } @else if (voiceRemaining() === 0) {
                    <p class="voice-hint">{{ v.noneLeft(perDay) }}</p>
                  } @else {
                    <p class="voice-hint">{{ v.hint(maxLabel) }}</p>
                    <p class="voice-hint">{{ v.remaining(voiceRemaining()) }}</p>
                  }
                }
                @if (transcript()) {
                  <details>
                    <summary>{{ v.understood }}</summary>
                    <p class="transcript">« {{ transcript() }} »</p>
                  </details>
                }
              }
            }
          </section>
        }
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
    .voice {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .voice ion-button {
      min-height: 48px;
      margin: 0;
    }
    /* Verrouillé mais lisible : pas d'opacité réduite (contraste du texte). */
    .locked {
      opacity: 1;
      --color: var(--telos-text-muted);
      --border-color: var(--telos-border);
    }
    .rec {
      --background: var(--telos-danger);
      --color: var(--telos-on-primary);
    }
    .voice-hint,
    .transcript {
      margin: 0;
      font-size: 14px;
      color: var(--telos-text-muted);
      display: flex;
      align-items: center;
      gap: 6px;
    }
    summary {
      font-size: 14px;
      color: var(--telos-primary);
      font-weight: 600;
      min-height: 44px;
      display: flex;
      align-items: center;
      cursor: pointer;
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
export class EveningSheetComponent implements OnInit, OnDestroy {
  data!: EveningSheetData;

  private readonly days = inject(DaysApi);
  private readonly goals = inject(GoalsApi);
  private readonly sheet = inject(GoalSheet);
  private readonly modals = inject(ModalController);
  private readonly auth = inject(AuthService);
  private readonly voiceApi = inject(VoiceApi);
  private readonly recorder = inject(VoiceRecorder);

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
  protected readonly v = FR.voice;
  /** Bouton vocal : service configuré sur le serveur et micro disponible. */
  protected readonly voiceOn = signal(false);
  /** Le vocal est réservé à la version premium, dans la limite de `LIMITS.voicePerDay` par jour. */
  protected readonly voicePremium = signal(false);
  protected readonly voiceRemaining = signal(0);
  protected readonly perDay = LIMITS.voicePerDay;
  protected readonly maxClock = clock(LIMITS.voiceMaxSeconds);
  protected readonly maxLabel = `${Math.round(LIMITS.voiceMaxSeconds / 60)} min`;
  protected readonly voiceState = signal<'idle' | 'recording' | 'thinking'>('idle');
  protected readonly voiceMessage = signal<string | null>(null);
  protected readonly transcript = signal<string | null>(null);
  protected readonly elapsed = computed(() => clock(this.recorder.seconds()));
  private source: DayEntrySource = 'manual';
  protected readonly companion = computed(() => {
    const user = this.auth.user();
    return user ? COMPANION_INFO[user.companion] : null;
  });

  constructor() {
    addIcons({ lockClosedOutline, micOutline, stopCircleOutline });
  }

  ngOnInit(): void {
    void this.load();
    if (this.recorder.supported()) {
      void this.voiceApi.status().then((status) => {
        this.voicePremium.set(status.premium);
        this.voiceRemaining.set(status.remainingToday);
        this.voiceOn.set(status.enabled);
      });
    }
  }

  ngOnDestroy(): void {
    this.recorder.cancel();
  }

  protected async startVoice(): Promise<void> {
    this.voiceMessage.set(null);
    try {
      await this.recorder.start(() => void this.stopVoice(true));
      this.voiceState.set('recording');
    } catch (error) {
      this.voiceMessage.set(
        error instanceof MicrophoneDeniedError ? this.v.micDenied : errorMessage(error),
      );
    }
  }

  /** `auto` : la durée maximale est atteinte, l'enregistrement part de lui-même. */
  protected async stopVoice(auto = false): Promise<void> {
    if (this.voiceState() !== 'recording') return;
    const audio = await this.recorder.stop();
    if (audio.size < 1000) {
      this.voiceState.set('idle');
      this.voiceMessage.set(this.v.tooShort);
      return;
    }
    this.voiceState.set('thinking');
    try {
      const proposal = await this.voiceApi.evening(this.data.date, audio);
      this.transcript.set(proposal.transcript || null);
      if (proposal.mood) this.mood.set(proposal.mood);
      if (proposal.note) this.note.set(proposal.note);
      for (const id of proposal.doneGoalIds) {
        const goal = this.todayGoals().find((g) => g.id === id && !g.done);
        if (goal) await this.toggleToday(goal);
      }
      const tomorrow = nextPeriodKey(this.data.date);
      for (const title of proposal.tomorrowGoals) {
        const created = await this.goals.create({ title, horizon: 'day', periodKey: tomorrow });
        this.tomorrowGoals.update((l) => [...l, created]);
      }
      const summary = voiceSummary(proposal) ?? this.v.nothing;
      this.voiceMessage.set(auto ? `${this.v.autoStopped(this.maxLabel)} ${summary}` : summary);
      if (proposal.mood || proposal.note) this.source = 'voice';
      // Un récit où rien n'a été entendu n'est pas décompté par le serveur.
      if (proposal.transcript) this.voiceRemaining.update((n) => Math.max(0, n - 1));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 429) this.voiceRemaining.set(0);
      if (error instanceof HttpErrorResponse && error.status === 403) this.voicePremium.set(false);
      this.voiceMessage.set(errorMessage(error));
    } finally {
      this.voiceState.set('idle');
    }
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
        this.source,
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
