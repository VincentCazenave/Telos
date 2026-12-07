import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonNote,
  IonRefresher,
  IonRefresherContent,
  IonToolbar,
} from '@ionic/angular';
import { type Correlations, LIMITS, type Mood, type MoodComparison } from '@telos/shared';
import { SpeechBubbleComponent } from '../companions/speech-bubble.component';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { FR } from '../i18n/fr';
import { ProgressBarComponent } from '../ui/progress-bar.component';
import { type CorrelationsView, CorrelationsService } from './correlations.service';
import { bestAndWorstDay, decimal, SAMPLE, strengthOf, verdictOf } from './correlations-view';

type ComparisonKey = 'allDone' | 'nextDay' | 'overload' | 'withGoals';
const COMPARISONS: readonly ComparisonKey[] = ['allDone', 'nextDay', 'overload', 'withGoals'];

interface Row {
  label: string;
  value: number;
  days: number;
}

interface ComparisonCard {
  key: ComparisonKey;
  title: string;
  rows: Row[] | null;
  verdict: string | null;
}

/** Corrélations humeur / objectifs, floutées jusqu'à 60 jours d'humeurs. */
@Component({
  selector: 'telos-correlations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    IonNote,
    IonRefresher,
    IonRefresherContent,
    SpeechBubbleComponent,
    ProgressBarComponent,
  ],
  templateUrl: './correlations.page.html',
  styleUrl: './correlations.page.scss',
})
export class CorrelationsPage {
  private readonly service = inject(CorrelationsService);
  private readonly auth = inject(AuthService);

  protected readonly t = FR.correlations;
  protected readonly weekdayInitials = FR.moods.weekdays;
  protected readonly minDays = LIMITS.correlationMinDays;
  protected readonly view = signal<CorrelationsView | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly companion = computed(() => this.auth.user()?.companion ?? 'grain');
  protected readonly locked = computed(() => !this.view()?.availability.unlocked);
  protected readonly daysLeft = computed(
    () => this.view()?.availability.daysRemaining ?? this.minDays,
  );
  /** Données affichées : un aperçu fictif, flouté, tant que c'est verrouillé. */
  protected readonly data = computed<Correlations | null>(() => {
    const v = this.view();
    if (!v) return null;
    return v.availability.unlocked ? v.correlations : SAMPLE;
  });

  protected readonly cards = computed<ComparisonCard[]>(() => {
    const data = this.data();
    if (!data) return [];
    return COMPARISONS.map((key) => {
      const c: MoodComparison | null = data[key];
      const texts = this.t[key];
      return {
        key,
        title: texts.title,
        rows: c
          ? [
              { label: texts.with, value: c.with, days: c.withDays },
              { label: texts.without, value: c.without, days: c.withoutDays },
            ]
          : null,
        verdict: c ? this.verdictText(c) : null,
      };
    });
  });

  protected readonly link = computed(() => {
    const r = this.data()?.coefficient;
    if (r === null || r === undefined) return null;
    const strength = strengthOf(r);
    const hint =
      strength === 'none'
        ? this.t.linkHint.none
        : r > 0
          ? this.t.linkHint.positive
          : this.t.linkHint.negative;
    return { strength: this.t.strength[strength], hint, percent: Math.abs(r) * 100 };
  });

  protected readonly week = computed(() => {
    const data = this.data();
    if (!data) return null;
    const pair = bestAndWorstDay(data);
    const names = FR.moods.weekdaysLong;
    return {
      bars: data.weekdays.map((v, i) => ({
        initial: this.weekdayInitials[i] ?? '',
        name: names[i] ?? '',
        value: v,
      })),
      sentence: pair ? this.t.bestDay(names[pair.best] ?? '', names[pair.worst] ?? '') : null,
    };
  });

  constructor() {
    void this.load();
  }

  protected async refresh(event: CustomEvent): Promise<void> {
    await this.load();
    await (event.target as HTMLIonRefresherElement).complete();
  }

  protected decimal = decimal;

  /** Couleur d'humeur la plus proche, toujours accompagnée de la valeur écrite. */
  protected moodVar(value: number): string {
    const mood = Math.min(5, Math.max(1, Math.round(value))) as Mood;
    return `var(--telos-mood-${mood})`;
  }

  protected rowLabel(row: Row): string {
    return `${row.label} : ${this.t.mood(decimal(row.value), this.t.days(row.days))}`;
  }

  private verdictText(c: MoodComparison): string {
    const v = verdictOf(c);
    if (v === 'same') return this.t.verdict.same;
    const d = decimal(Math.abs(c.delta));
    return v === 'better' ? this.t.verdict.better(d) : this.t.verdict.worse(d);
  }

  private async load(): Promise<void> {
    try {
      this.view.set(await this.service.load());
      this.error.set(null);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
