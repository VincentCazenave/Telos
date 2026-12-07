import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { IonButton, ModalController } from '@ionic/angular';
import { CompanionComponent } from '../companions/companion.component';
import { AuthService } from '../core/auth.service';
import { FR } from '../i18n/fr';

/** Pop-up « Tu as débloqué tes corrélations », présentée par le compagnon. */
@Component({
  selector: 'telos-unlock-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonButton, CompanionComponent],
  template: `
    <div class="dialog" role="dialog" aria-labelledby="unlock-title">
      <telos-companion [companion]="companion()" [mood]="5" [size]="112" decorative />
      <h2 id="unlock-title" class="telos-screen-title">{{ t.unlockedTitle }}</h2>
      <p>{{ t.unlockedText }}</p>
      <ion-button expand="block" (click)="close('open')">{{ t.unlockedCta }}</ion-button>
      <ion-button expand="block" fill="clear" (click)="close('later')">{{ t.later }}</ion-button>
    </div>
  `,
  styles: `
    .dialog {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 24px 20px 12px;
      gap: 8px;
    }
    h2 {
      margin: 8px 0 0;
      font-size: 22px;
    }
    p {
      margin: 0 0 12px;
      color: var(--telos-text-muted);
      line-height: 1.45;
    }
    ion-button {
      width: 100%;
      min-height: 48px;
    }
  `,
})
export class UnlockDialogComponent {
  private readonly modals = inject(ModalController);
  protected readonly t = FR.correlations;
  private readonly auth = inject(AuthService);
  protected readonly companion = computed(() => this.auth.user()?.companion ?? 'grain');

  protected close(role: 'open' | 'later'): Promise<boolean> {
    return this.modals.dismiss(null, role);
  }
}
