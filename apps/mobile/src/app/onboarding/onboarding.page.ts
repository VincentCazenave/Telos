import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonNote } from '@ionic/angular';
import { COMPANIONS, type CompanionId, LIMITS } from '@telos/shared';
import { addIcons } from 'ionicons';
import { chevronBackOutline } from 'ionicons/icons';
import { CredentialsFormComponent } from '../auth/credentials-form.component';
import { CompanionComponent } from '../companions/companion.component';
import { COMPANION_INFO } from '../companions/companions';
import { SpeechBubbleComponent } from '../companions/speech-bubble.component';
import { errorMessage } from '../core/api-error';
import type { Credentials } from '../core/auth.service';
import { NotificationPermission } from '../core/notification-permission';
import { FR } from '../i18n/fr';
import { ONBOARDING_STEPS, OnboardingService } from './onboarding.service';

@Component({
  selector: 'telos-onboarding',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    IonContent,
    IonButton,
    IonIcon,
    IonInput,
    IonNote,
    CompanionComponent,
    SpeechBubbleComponent,
    CredentialsFormComponent,
  ],
  templateUrl: './onboarding.page.html',
  styleUrl: './onboarding.page.scss',
})
export class OnboardingPage {
  protected readonly flow = inject(OnboardingService);
  private readonly permission = inject(NotificationPermission);
  private readonly router = inject(Router);
  private readonly hero = viewChild(CompanionComponent);

  protected readonly t = FR.onboarding;
  protected readonly total = ONBOARDING_STEPS;
  protected readonly stepsArray = Array.from({ length: ONBOARDING_STEPS }, (_, i) => i + 1);
  protected readonly companions = COMPANIONS;
  protected readonly info = COMPANION_INFO;
  protected readonly goalMax = LIMITS.goalTitleMax;

  protected readonly current = computed(() => COMPANION_INFO[this.flow.companion()]);
  protected readonly accent = computed(() => `var(${this.current().accentVar})`);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly permissionDenied = signal(false);

  constructor() {
    addIcons({ chevronBackOutline });
  }

  protected pick(id: CompanionId): void {
    this.flow.companion.set(id);
    this.hero()?.cheer();
  }

  protected useIdea(idea: string): void {
    this.flow.firstGoal.set(idea);
  }

  protected skipGoal(): void {
    this.flow.firstGoal.set('');
    this.flow.next();
  }

  protected async enableReminders(): Promise<void> {
    const granted = await this.permission.request();
    this.flow.remindersEnabled.set(granted);
    if (!granted) {
      this.permissionDenied.set(true);
      return;
    }
    this.flow.next();
  }

  protected skipReminders(): void {
    this.flow.remindersEnabled.set(false);
    this.flow.next();
  }

  protected async createAccount(credentials: Credentials & { name?: string }): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const wantedGoal = this.flow.firstGoal().trim() !== '';
      const { goalCreated } = await this.flow.finish(credentials);
      const goalFailed = wantedGoal && !goalCreated;
      await this.router.navigateByUrl('/tabs/aujourdhui', {
        replaceUrl: true,
        state: goalFailed ? { notice: this.t.goalFailed } : {},
      });
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
