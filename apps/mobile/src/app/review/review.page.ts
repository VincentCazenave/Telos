import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonNote,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { daysBetween, dayKeysIn, isValidPeriodKey, LIMITS, MOOD_LABELS } from '@telos/shared';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';
import { SpeechBubbleComponent } from '../companions/speech-bubble.component';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { DaysApi } from '../core/days.api';
import { monthName } from '../core/format';
import { GoalsApi } from '../core/goals.api';
import { ReviewsApi } from '../core/reviews.api';
import { Today } from '../core/today';
import { FR } from '../i18n/fr';
import { averageMood } from '../moods/mood-stats';
import { cleanLines, prefillReview } from './review-prefill';

type Side = 'plus' | 'minus';

/** Bilan du mois en + et −, prérempli à partir des objectifs. */
@Component({
  selector: 'telos-review',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    IonInput,
    IonButton,
    IonIcon,
    IonNote,
    SpeechBubbleComponent,
  ],
  templateUrl: './review.page.html',
  styleUrl: './review.page.scss',
})
export class ReviewPage {
  private readonly reviews = inject(ReviewsApi);
  private readonly goals = inject(GoalsApi);
  private readonly days = inject(DaysApi);
  private readonly toasts = inject(ToastController);
  private readonly auth = inject(AuthService);
  private readonly today = inject(Today);

  protected readonly t = FR.review;
  protected readonly itemMax = LIMITS.reviewItemMax;
  protected readonly itemsMax = LIMITS.reviewItemsMax;
  protected readonly month = this.initialMonth();
  protected readonly plus = signal<string[]>([]);
  protected readonly minus = signal<string[]>([]);
  protected readonly prefilled = signal(false);
  protected readonly averageLabel = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly title = this.t.title(monthName(this.month));
  protected readonly companion = computed(() => this.auth.user()?.companion ?? null);

  constructor() {
    addIcons({ closeOutline });
    void this.load();
  }

  protected list(side: Side) {
    return side === 'plus' ? this.plus : this.minus;
  }

  protected setLine(side: Side, index: number, value: string | null | undefined): void {
    this.list(side).update((l) => l.map((line, i) => (i === index ? (value ?? '') : line)));
  }

  protected addLine(side: Side): void {
    this.list(side).update((l) => (l.length < this.itemsMax ? [...l, ''] : l));
  }

  protected removeLine(side: Side, index: number): void {
    this.list(side).update((l) => l.filter((_, i) => i !== index));
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const saved = await this.reviews.put(
        this.month,
        cleanLines(this.plus()),
        cleanLines(this.minus()),
      );
      this.plus.set(saved.plus);
      this.minus.set(saved.minus);
      this.prefilled.set(false);
      const toast = await this.toasts.create({
        message: this.t.saved,
        duration: 1800,
        position: 'top',
      });
      await toast.present();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private initialMonth(): string {
    const param = inject(ActivatedRoute).snapshot.paramMap.get('month');
    return param && isValidPeriodKey('month', param) ? param : this.today.key('month');
  }

  private async load(): Promise<void> {
    try {
      const days = dayKeysIn(this.month);
      const [review, monthGoals, entries] = await Promise.all([
        this.reviews.get(this.month),
        this.goals.list('month', this.month),
        this.days.range(days[0] ?? `${this.month}-01`, days[days.length - 1] ?? `${this.month}-28`),
      ]);
      if (review) {
        this.plus.set(review.plus);
        this.minus.set(review.minus);
      } else {
        const lastDay = days[days.length - 1] ?? this.month;
        const monthEnding = daysBetween(this.today.key('day'), lastDay) <= 2;
        const draft = prefillReview({ goals: monthGoals, entries, monthEnding });
        this.plus.set(draft.plus);
        this.minus.set(draft.minus);
        this.prefilled.set(true);
      }
      const avg = averageMood(entries);
      this.averageLabel.set(avg ? FR.moods.averageMonth(MOOD_LABELS[avg]) : null);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
