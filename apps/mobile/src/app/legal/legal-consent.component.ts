import { booleanAttribute, ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonCheckbox } from '@ionic/angular';
import { FR } from '../i18n/fr';

/**
 * Accord aux CGU et à la politique de confidentialité. Avec `checkbox`, une case
 * à cocher (consentement explicite pour les humeurs, à la création du compte) ;
 * sans, une simple mention.
 */
@Component({
  selector: 'telos-legal-consent',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IonCheckbox],
  template: `
    @if (checkbox()) {
      <ion-checkbox
        labelPlacement="end"
        justify="start"
        [checked]="accepted()"
        (ionChange)="accepted.set($event.detail.checked)"
        ><span class="text"
          >{{ t.accept }} <a routerLink="/legal/cgu">{{ t.cgu }}</a> {{ t.and }}
          <a routerLink="/legal/confidentialite">{{ t.privacy }}</a>{{ t.moods }}</span
        ></ion-checkbox
      >
    } @else {
      <p class="text mention">
        {{ prefix() }} <a routerLink="/legal/cgu">{{ t.cgu }}</a> {{ t.and }}
        <a routerLink="/legal/confidentialite">{{ t.privacy }}</a>.
      </p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    ion-checkbox {
      --size: 22px;
      min-height: 44px;
      width: 100%;
    }
    .text {
      white-space: normal;
      font-size: 13px;
      line-height: 1.45;
      color: var(--telos-text-muted);
    }
    .mention {
      margin: 0;
      text-align: center;
    }
    a {
      color: var(--telos-primary);
      font-weight: 600;
    }
  `,
})
export class LegalConsentComponent {
  readonly checkbox = input(false, { transform: booleanAttribute });
  readonly prefix = input(FR.legal.continuing);
  readonly accepted = model(false);
  protected readonly t = FR.legal;
}
