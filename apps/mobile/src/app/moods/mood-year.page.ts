import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonNote,
  IonToolbar,
} from '@ionic/angular';
import {
  dayKeysIn,
  type DayEntry,
  type Goal,
  isValidPeriodKey,
  MOOD_LABELS,
  MOODS,
  periodKeyFor,
  progressOf,
  shiftPeriodKey,
} from '@telos/shared';
import { CompanionComponent } from '../companions/companion.component';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { DaysApi } from '../core/days.api';
import { formatPeriod, monthName } from '../core/format';
import { GoalsApi } from '../core/goals.api';
import { Today } from '../core/today';
import { FR } from '../i18n/fr';
import { PeriodNavComponent } from '../ui/period-nav.component';
import { calendarCells, moodDistribution } from './mood-stats';

const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** L'année en humeurs : une case par jour, détail d'un mois puis d'un jour. */
@Component({
  selector: 'telos-mood-year',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    IonNote,
    CompanionComponent,
    PeriodNavComponent,
  ],
  templateUrl: './mood-year.page.html',
  styleUrl: './mood-year.page.scss',
})
export class MoodYearPage {
  private readonly days = inject(DaysApi);
  private readonly goalsApi = inject(GoalsApi);
  private readonly auth = inject(AuthService);
  private readonly today = inject(Today);

  protected readonly t = FR.moods;
  protected readonly labels = MOOD_LABELS;
  protected readonly moods = MOODS;
  protected readonly initials = MONTH_INITIALS;

  protected readonly year = signal(this.initialYear());
  protected readonly entries = signal<Map<string, DayEntry>>(new Map());
  protected readonly selectedMonth = signal<string | null>(null);
  protected readonly selectedDay = signal<string | null>(null);
  protected readonly dayGoals = signal<Goal[]>([]);
  protected readonly error = signal<string | null>(null);

  protected readonly companion = computed(() => this.auth.user()?.companion ?? 'grain');
  protected readonly todayKey = this.today.key('day');
  /** Jour d'inscription : les cases d'avant ne sont pas « oubliées ». */
  protected readonly signupKey = computed(() => {
    const user = this.auth.user();
    if (!user?.createdAt) return '';
    return periodKeyFor('day', new Date(user.createdAt), user.timezone);
  });

  /** Jour à venir, ou d'avant l'inscription : rien à noter. */
  protected isOutside(day: string): boolean {
    return day > this.todayKey || day < this.signupKey();
  }
  protected readonly months = computed(() =>
    Array.from({ length: 12 }, (_, i) => {
      const key = `${this.year()}-${String(i + 1).padStart(2, '0')}`;
      const keys = dayKeysIn(key);
      return {
        key,
        initial: MONTH_INITIALS[i] ?? '',
        name: capitalize(monthName(key)),
        days: keys,
        noted: keys.filter((d) => this.entries().has(d)).length,
      };
    }),
  );
  protected readonly distribution = computed(() => moodDistribution([...this.entries().values()]));
  protected readonly totalDays = computed(() => dayKeysIn(this.year()).length);
  protected readonly cells = computed(() => {
    const m = this.selectedMonth();
    return m ? calendarCells(m) : [];
  });
  protected readonly dayEntry = computed(() => {
    const d = this.selectedDay();
    return d ? (this.entries().get(d) ?? null) : null;
  });
  protected readonly dayProgress = computed(() => progressOf(this.dayGoals()));

  constructor() {
    void this.load();
  }

  protected shift(offset: number): void {
    this.year.update((y) => shiftPeriodKey(y, offset));
    this.selectedMonth.set(null);
    this.selectedDay.set(null);
    void this.load();
  }

  protected openMonth(key: string): void {
    this.selectedMonth.set(this.selectedMonth() === key ? null : key);
    this.selectedDay.set(null);
  }

  protected async openDay(key: string): Promise<void> {
    this.selectedDay.set(key);
    this.dayGoals.set([]);
    try {
      const goals = await this.goalsApi.list('day', key);
      if (this.selectedDay() === key) this.dayGoals.set(goals);
    } catch {
      // le détail reste utile sans les objectifs
    }
  }

  protected moodOf(day: string): number | null {
    return this.entries().get(day)?.mood ?? null;
  }

  protected dayNumber(day: string): string {
    return String(Number(day.slice(8)));
  }

  protected dayLabel(day: string): string {
    const mood = this.entries().get(day)?.mood;
    return this.t.dayLabel(formatPeriod(day, 'day'), mood ? MOOD_LABELS[mood] : null);
  }

  protected formatDay(day: string): string {
    return formatPeriod(day, 'day');
  }

  private initialYear(): string {
    const fromRoute = inject(ActivatedRoute).snapshot.queryParamMap.get('annee');
    return fromRoute && isValidPeriodKey('year', fromRoute) ? fromRoute : this.today.key('year');
  }

  private async load(): Promise<void> {
    const year = this.year();
    try {
      const list = await this.days.range(`${year}-01-01`, `${year}-12-31`);
      if (year !== this.year()) return;
      this.entries.set(new Map(list.map((e) => [e.date, e])));
      this.error.set(null);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
