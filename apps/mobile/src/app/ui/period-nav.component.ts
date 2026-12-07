import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { chevronBackOutline, chevronForwardOutline } from 'ionicons/icons';

/** Boutons « période précédente / suivante » (44 px). */
@Component({
  selector: 'telos-period-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonButton, IonIcon],
  template: `
    <ion-button fill="clear" [attr.aria-label]="previousLabel()" (click)="previous.emit()">
      <ion-icon slot="icon-only" name="chevron-back-outline" aria-hidden="true" />
    </ion-button>
    <ion-button fill="clear" [attr.aria-label]="nextLabel()" (click)="next.emit()">
      <ion-icon slot="icon-only" name="chevron-forward-outline" aria-hidden="true" />
    </ion-button>
  `,
  styles: `
    :host {
      display: flex;
    }
    ion-button {
      --color: var(--telos-text);
      width: 44px;
      height: 44px;
      margin: 0;
    }
  `,
})
export class PeriodNavComponent {
  readonly previousLabel = input.required<string>();
  readonly nextLabel = input.required<string>();
  readonly previous = output();
  readonly next = output();

  constructor() {
    addIcons({ chevronBackOutline, chevronForwardOutline });
  }
}
