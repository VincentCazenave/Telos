import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { IonButton, IonIcon, IonInput, IonNote, IonSpinner } from '@ionic/angular';
import { LIMITS } from '@telos/shared';
import { addIcons } from 'ionicons';
import { eyeOffOutline, eyeOutline } from 'ionicons/icons';
import type { Credentials } from '../core/auth.service';
import { FR } from '../i18n/fr';

/** Email + mot de passe (+ prénom à l'inscription), partagé par la connexion et la création du compte. */
@Component({
  selector: 'telos-credentials-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IonInput, IonIcon, IonButton, IonNote, IonSpinner],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (mode() === 'register') {
        <ion-input
          formControlName="name"
          autocomplete="given-name"
          autocapitalize="words"
          labelPlacement="stacked"
          [maxlength]="nameMax"
          [label]="t.name"
          [placeholder]="t.namePlaceholder"
        />
      }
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
        [type]="showPassword() ? 'text' : 'password'"
        labelPlacement="stacked"
        [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'"
        [label]="t.password"
        [helperText]="mode() === 'register' ? t.passwordHint : ''"
      >
        <ion-button
          slot="end"
          fill="clear"
          class="eye"
          [attr.aria-label]="showPassword() ? t.hidePassword : t.showPassword"
          [attr.aria-pressed]="showPassword()"
          (click)="showPassword.set(!showPassword())"
        >
          <ion-icon
            slot="icon-only"
            aria-hidden="true"
            [name]="showPassword() ? 'eye-off-outline' : 'eye-outline'"
          />
        </ion-button>
      </ion-input>
      @if (error() || localError()) {
        <ion-note color="danger" role="alert">{{ error() || localError() }}</ion-note>
      }
      <ion-button type="submit" expand="block" [disabled]="busy()">
        @if (busy()) {
          <ion-spinner name="crescent" aria-hidden="true" />
        } @else {
          {{ submitLabel() }}
        }
      </ion-button>
    </form>
  `,
  styles: `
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
    ion-note {
      white-space: pre-line;
    }
    .eye {
      --color: var(--telos-text-muted);
      min-width: 44px;
      min-height: 44px;
      margin: 0;
    }
  `,
})
export class CredentialsFormComponent {
  readonly mode = input<'login' | 'register'>('login');
  readonly submitLabel = input.required<string>();
  readonly busy = input(false);
  readonly error = input<string | null>(null);
  readonly submitted = output<Credentials & { name?: string }>();

  protected readonly t = FR.auth;
  protected readonly nameMax = LIMITS.nameMax;
  protected readonly localError = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.maxLength(LIMITS.nameMax)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(LIMITS.passwordMin)]],
  });

  constructor() {
    addIcons({ eyeOutline, eyeOffOutline });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.localError.set(this.t.invalid(LIMITS.passwordMin));
      return;
    }
    this.localError.set(null);
    const { name, email, password } = this.form.getRawValue();
    const trimmed = this.mode() === 'register' ? name.trim() : '';
    this.submitted.emit({ email: email.trim(), password, ...(trimmed ? { name: trimmed } : {}) });
  }
}
