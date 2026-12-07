import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { IonButton, IonInput, IonNote, IonSpinner } from '@ionic/angular';
import { LIMITS } from '@telos/shared';
import type { Credentials } from '../core/auth.service';
import { FR } from '../i18n/fr';

/** Email + mot de passe, partagé par la connexion et la création du compte. */
@Component({
  selector: 'telos-credentials-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IonInput, IonButton, IonNote, IonSpinner],
  template: `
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
    }
    ion-note {
      white-space: pre-line;
    }
  `,
})
export class CredentialsFormComponent {
  readonly mode = input<'login' | 'register'>('login');
  readonly submitLabel = input.required<string>();
  readonly busy = input(false);
  readonly error = input<string | null>(null);
  readonly submitted = output<Credentials>();

  protected readonly t = FR.auth;
  protected readonly localError = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(LIMITS.passwordMin)]],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.localError.set(this.t.invalid(LIMITS.passwordMin));
      return;
    }
    this.localError.set(null);
    const { email, password } = this.form.getRawValue();
    this.submitted.emit({ email: email.trim(), password });
  }
}
