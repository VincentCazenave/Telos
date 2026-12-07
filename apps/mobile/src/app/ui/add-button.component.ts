import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';

/** Bouton carré « + » (44 px), couleur primaire. */
@Component({
  selector: 'telos-add-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon],
  template: `
    <button
      type="button"
      [attr.aria-label]="label()"
      [disabled]="disabled()"
      (click)="pressed.emit()"
    >
      <ion-icon name="add-outline" aria-hidden="true" />
    </button>
  `,
  styles: `
    button {
      width: 44px;
      height: 44px;
      border-radius: 14px;
      border: 0;
      background: var(--telos-primary);
      color: var(--telos-on-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.4;
    }
  `,
})
export class AddButtonComponent {
  readonly label = input.required<string>();
  readonly disabled = input(false);
  readonly pressed = output();

  constructor() {
    addIcons({ addOutline });
  }
}
