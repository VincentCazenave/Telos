import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonNote, IonSpinner } from '@ionic/angular';
import { computeWrap, isValidPeriodKey } from '@telos/shared';
import { addIcons } from 'ionicons';
import { closeOutline } from 'ionicons/icons';
import { CompanionComponent } from '../companions/companion.component';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { Today } from '../core/today';
import { WrapApi } from '../core/wrap.api';
import { FR } from '../i18n/fr';
import { type Slide, wrapSlides } from './wrap-slides';

/** Wrap annuel façon « stories » : un écran à la fois, on tape pour avancer. */
@Component({
  selector: 'telos-wrap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, IonButton, IonIcon, IonNote, IonSpinner, CompanionComponent],
  host: { '(document:keydown)': 'onKey($event)' },
  templateUrl: './wrap.page.html',
  styleUrl: './wrap.page.scss',
})
export class WrapPage {
  private readonly api = inject(WrapApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly t = FR.wrap;
  protected readonly year = this.yearParam();
  protected readonly slides = signal<Slide[]>([]);
  protected readonly index = signal(0);
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly shareText = signal('');
  protected readonly canShare = typeof navigator !== 'undefined' && 'share' in navigator;

  protected readonly companion = computed(() => this.auth.user()?.companion ?? 'grain');
  protected readonly slide = computed(() => this.slides()[this.index()] ?? null);
  protected readonly last = computed(() => this.index() === this.slides().length - 1);

  constructor() {
    addIcons({ closeOutline });
    void this.load();
  }

  protected next(): void {
    if (!this.last()) this.index.update((i) => i + 1);
  }

  protected previous(): void {
    this.index.update((i) => Math.max(0, i - 1));
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') this.next();
    if (event.key === 'ArrowLeft') this.previous();
    if (event.key === 'Escape') void this.close();
  }

  protected close(): Promise<boolean> {
    return this.router.navigateByUrl('/tabs/annee');
  }

  protected async share(): Promise<void> {
    try {
      await navigator.share({ text: this.shareText() });
    } catch {
      // partage annulé
    }
  }

  private yearParam(): string {
    const param = inject(ActivatedRoute).snapshot.paramMap.get('year') ?? '';
    return isValidPeriodKey('year', param) ? param : inject(Today).key('year');
  }

  private async load(): Promise<void> {
    try {
      const wrap = computeWrap(await this.api.year(this.year));
      this.slides.set(wrapSlides(wrap));
      this.shareText.set(this.t.shareText(this.year, wrap.daysNoted, wrap.goals.day.done));
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
