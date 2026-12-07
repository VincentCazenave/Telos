import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonInput, IonNote, IonSpinner } from '@ionic/angular';
import { LIMITS } from '@telos/shared';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { FR } from '../i18n/fr';

/**
 * Connexion et inscription simple. L'onboarding complet (choix du compagnon,
 * premier objectif, rappels) arrive au lot 5 et finira sur l'inscription.
 */
@Component({
  selector: 'telos-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IonContent, IonInput, IonButton, IonNote, IonSpinner],
  template: `
    <ion-content>
      <main class="wrap">
        <p class="brand telos-display">{{ appName }}</p>
        <h1 class="telos-screen-title">
          {{ mode() === 'login' ? t.loginTitle : t.registerTitle }}
        </h1>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <ion-input
            formControlName="email"
            type="email"
            inputmode="email"
            autocomplete="email"
            labelPlacement="stacked"
            [label]="t.email"
          />
          <ion-input
            formControlName="password"
            type="password"
            labelPlacement="stacked"
            [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'"
            [label]="t.password"
            [helperText]="mode() === 'register' ? t.passwordHint : ''"
          />

          @if (error()) {
            <ion-note color="danger" role="alert">{{ error() }}</ion-note>
          }

          <ion-button type="submit" expand="block" [disabled]="busy()">
            @if (busy()) {
              <ion-spinner name="crescent" aria-hidden="true" />
            } @else {
              {{ mode() === 'login' ? t.login : t.register }}
            }
          </ion-button>
        </form>

        <ion-button fill="clear" expand="block" (click)="toggle()">
          {{ mode() === 'login' ? t.switchToRegister : t.switchToLogin }}
        </ion-button>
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
      padding-top: 15vh;
    }
    .brand {
      color: var(--telos-primary);
      font-size: 20px;
      font-weight: 700;
      margin: 0;
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    ion-input {
      --border-radius: var(--telos-radius-control);
      --background: var(--telos-surface);
      --border-color: var(--telos-border);
      --highlight-color-focused: var(--telos-primary);
      --padding-start: 14px;
      --padding-end: 14px;
      min-height: 56px;
      border: 1px solid var(--telos-border);
      border-radius: var(--telos-radius-control);
    }
    ion-note {
      white-space: pre-line;
    }
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly t = FR.auth;
  protected readonly appName = FR.app.name;
  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(LIMITS.passwordMin)]],
  });

  protected toggle(): void {
    this.mode.update((m) => (m === 'login' ? 'register' : 'login'));
    this.error.set(null);
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(
        `Entre un email valide et un mot de passe de ${LIMITS.passwordMin} caractères minimum.`,
      );
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const credentials = this.form.getRawValue();
      if (this.mode() === 'login') {
        const user = await this.auth.login(credentials);
        await this.theme.set(user.theme);
      } else {
        await this.auth.register({
          ...credentials,
          theme: this.theme.preference(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
      }
      await this.router.navigateByUrl('/tabs/aujourdhui', { replaceUrl: true });
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
