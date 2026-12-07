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
import { type AuthProvider, COMPANIONS, type CompanionId, LIMITS } from '@telos/shared';
import { addIcons } from 'ionicons';
import { chevronBackOutline } from 'ionicons/icons';
import { CredentialsFormComponent } from '../auth/credentials-form.component';
import { SocialButtonsComponent } from '../auth/social-buttons.component';
import { CompanionComponent } from '../companions/companion.component';
import { COMPANION_INFO } from '../companions/companions';
import { SpeechBubbleComponent } from '../companions/speech-bubble.component';
import { errorMessage } from '../core/api-error';
import type { Credentials } from '../core/auth.service';
import { NotificationPermission } from '../core/notification-permission';
import { SocialAuth, SocialCancelledError } from '../core/social-auth';
import { FR } from '../i18n/fr';
import { LegalConsentComponent } from '../legal/legal-consent.component';
import { type FinishResult, ONBOARDING_STEPS, OnboardingService } from './onboarding.service';

@Component({
  selector: 'telos-onboarding',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LegalConsentComponent,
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
    SocialButtonsComponent,
  ],
  templateUrl: './onboarding.page.html',
  styleUrl: './onboarding.page.scss',
})
export class OnboardingPage {
  protected readonly flow = inject(OnboardingService);
  private readonly permission = inject(NotificationPermission);
  private readonly router = inject(Router);
  private readonly social = inject(SocialAuth);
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

  /** Consentement aux CGU et au traitement des humeurs, obligatoire pour créer le compte. */
  protected readonly consent = signal(false);

  protected createAccount(credentials: Credentials & { name?: string }): Promise<void> {
    return this.run(() => this.flow.finish(credentials));
  }

  protected createAccountWith(provider: AuthProvider): Promise<void> {
    return this.run(async () =>
      this.flow.finishWith(provider, await this.social.idToken(provider)),
    );
  }

  private async run(signUp: () => Promise<FinishResult>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    if (!this.consent()) {
      this.error.set(FR.legal.required);
      this.busy.set(false);
      return;
    }
    try {
      const { goalFailed } = await signUp();
      await this.router.navigateByUrl('/tabs/aujourdhui', {
        replaceUrl: true,
        state: goalFailed ? { notice: this.t.goalFailed } : {},
      });
    } catch (error) {
      if (!(error instanceof SocialCancelledError)) this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
