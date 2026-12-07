import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonContent } from '@ionic/angular';
import { FR } from '../../i18n/fr';

@Component({
  selector: 'telos-year',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent],
  template: `
    <ion-content class="telos-page">
      <h1 class="telos-screen-title">{{ title }}</h1>
      <p class="telos-caption">{{ placeholder }}</p>
    </ion-content>
  `,
})
export class YearPage {
  protected readonly title = FR.tabs.year;
  protected readonly placeholder = FR.placeholders.year;
}
