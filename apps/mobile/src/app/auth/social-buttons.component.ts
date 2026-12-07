import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import type { AuthProvider } from '@telos/shared';
import { addIcons } from 'ionicons';
import { logoApple, logoGoogle } from 'ionicons/icons';
import { SocialAuth } from '../core/social-auth';
import { FR } from '../i18n/fr';

/** Boutons « Continuer avec Apple / Google », puis le séparateur vers l'email. */
@Component({
  selector: 'telos-social-buttons',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonButton, IonIcon],
  template: `
    @if (providers.length) {
      <div class="buttons">
        @for (p of providers; track p) {
          <ion-button expand="block" [class]="p" [disabled]="busy()" (click)="chosen.emit(p)">
            <ion-icon
              slot="start"
              [name]="p === 'apple' ? 'logo-apple' : 'logo-google'"
              aria-hidden="true"
            />
            {{ t[p] }}
          </ion-button>
        }
      </div>
      <p class="or">
        <span>{{ t.or }}</span>
      </p>
    }
  `,
  styles: `
    .buttons {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    ion-button {
      min-height: 48px;
      margin: 0;
      font-weight: 600;
    }
    .apple {
      --background: var(--telos-apple-bg);
      --color: var(--telos-apple-fg);
    }
    .google {
      --background: var(--telos-surface);
      --color: var(--telos-text);
      --border-color: var(--telos-border);
      --border-style: solid;
      --border-width: 1px;
    }
    .or {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 4px 0 0;
      color: var(--telos-text-muted);
      font-size: 14px;
    }
    .or::before,
    .or::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--telos-border);
    }
  `,
})
export class SocialButtonsComponent {
  readonly busy = input(false);
  readonly chosen = output<AuthProvider>();
  protected readonly t = FR.social;
  protected readonly providers = inject(SocialAuth).providers();

  constructor() {
    addIcons({ logoApple, logoGoogle });
  }
}
