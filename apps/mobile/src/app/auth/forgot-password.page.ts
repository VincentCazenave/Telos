import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonInput, IonNote, IonSpinner } from '@ionic/angular';
import { LIMITS } from '@telos/shared';
import { SpeechBubbleComponent } from '../companions/speech-bubble.component';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { FR } from '../i18n/fr';

/**
 * Mot de passe oublié en deux étapes : l'email (un code est envoyé), puis le code
 * et le nouveau mot de passe. La session s'ouvre directement après.
 */
@Component({
  selector: 'telos-forgot-password',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonInput,
    IonButton,
    IonNote,
    IonSpinner,
    SpeechBubbleComponent,
  ],
  template: `
    <ion-content>
      <main class="wrap">
        <a class="back" routerLink="/connexion">← {{ t.back }}</a>
        <h1 class="telos-display title">{{ t.title }}</h1>

        @if (step() === 'email') {
          <telos-speech-bubble companion="grain" [mood]="3" [text]="t.askHint" />
          <form [formGroup]="emailForm" (ngSubmit)="send()" novalidate>
            <ion-input
              formControlName="email"
              type="email"
              inputmode="email"
              autocomplete="email"
              labelPlacement="stacked"
              [label]="auth.email"
            />
            @if (error()) {
              <ion-note color="danger" role="alert">{{ error() }}</ion-note>
            }
            <ion-button type="submit" expand="block" [disabled]="busy()">
              @if (busy()) {
                <ion-spinner name="crescent" aria-hidden="true" />
              } @else {
                {{ t.send }}
              }
            </ion-button>
          </form>
        } @else {
          <telos-speech-bubble companion="grain" [mood]="4" [text]="sentHint()" />
          <form [formGroup]="resetForm" (ngSubmit)="save()" novalidate>
            <ion-input
              formControlName="code"
              inputmode="numeric"
              autocomplete="one-time-code"
              class="code"
              labelPlacement="stacked"
              [maxlength]="digits"
              [label]="t.code"
            />
            <ion-input
              formControlName="password"
              type="password"
              autocomplete="new-password"
              labelPlacement="stacked"
              [label]="t.newPassword"
              [helperText]="auth.passwordHint"
            />
            @if (error()) {
              <ion-note color="danger" role="alert">{{ error() }}</ion-note>
            }
            <ion-button type="submit" expand="block" [disabled]="busy()">
              @if (busy()) {
                <ion-spinner name="crescent" aria-hidden="true" />
              } @else {
                {{ t.save }}
              }
            </ion-button>
          </form>
          <div class="links">
            <ion-button fill="clear" [disabled]="busy()" (click)="send()">{{
              t.resend
            }}</ion-button>
            <ion-button fill="clear" [disabled]="busy()" (click)="restart()">
              {{ t.changeEmail }}
            </ion-button>
          </div>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .wrap {
      display: flex;
      flex-direction: column;
      gap: var(--telos-gap);
      max-width: 420px;
      margin: 0 auto;
      padding-top: calc(env(safe-area-inset-top) + 16px);
    }
    .back {
      align-self: flex-start;
      color: var(--telos-primary);
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      min-height: 44px;
    }
    .title {
      font-size: 28px;
      margin: 0;
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    ion-input {
      --background: var(--telos-surface);
      --highlight-color-focused: var(--telos-primary);
      --padding-start: 14px;
      --padding-end: 14px;
      min-height: 56px;
      border: 1px solid var(--telos-border);
      border-radius: var(--telos-radius-control);
      overflow: hidden;
    }
    ion-input ::ng-deep .helper-text {
      color: var(--telos-text-muted);
    }
    /* Seul le code est espacé, pas son libellé. */
    .code ::ng-deep input {
      font-size: 22px;
      letter-spacing: 6px;
    }
    .links {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
    }
    .links ion-button {
      --color: var(--telos-primary);
      min-height: 44px;
    }
  `,
})
export class ForgotPasswordPage {
  private readonly authService = inject(AuthService);
  private readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly t = FR.reset;
  protected readonly auth = FR.auth;
  protected readonly digits = LIMITS.resetCodeLength;
  protected readonly step = signal<'email' | 'code'>('email');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly sentHint = signal('');

  protected readonly emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly resetForm = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^\s*\d{6}\s*$/)]],
    password: ['', [Validators.required, Validators.minLength(LIMITS.passwordMin)]],
  });

  private get email(): string {
    return this.emailForm.getRawValue().email.trim();
  }

  protected async send(): Promise<void> {
    if (this.emailForm.invalid) {
      this.error.set(this.t.invalidEmail);
      return;
    }
    await this.run(async () => {
      await this.authService.forgotPassword(this.email);
      this.sentHint.set(this.t.sentHint(this.email, LIMITS.resetCodeMinutes));
      this.step.set('code');
    });
  }

  protected async save(): Promise<void> {
    if (this.resetForm.invalid) {
      this.error.set(this.t.invalidForm(LIMITS.resetCodeLength, LIMITS.passwordMin));
      return;
    }
    const { code, password } = this.resetForm.getRawValue();
    await this.run(async () => {
      const user = await this.authService.resetPassword({
        email: this.email,
        code: code.trim(),
        password,
      });
      await this.theme.set(user.theme);
      await this.router.navigateByUrl('/tabs/aujourdhui', { replaceUrl: true });
    });
  }

  protected restart(): void {
    this.error.set(null);
    this.resetForm.reset();
    this.step.set('email');
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await action();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
