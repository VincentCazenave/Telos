import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonContent } from '@ionic/angular';
import { FR } from '../../i18n/fr';

@Component({
  selector: 'telos-month',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent],
  template: `
    <ion-content class="telos-page">
      <h1 class="telos-screen-title">{{ title }}</h1>
      <p class="telos-caption">{{ placeholder }}</p>
    </ion-content>
  `,
})
export class MonthPage {
  protected readonly title = FR.tabs.month;
  protected readonly placeholder = FR.placeholders.month;
}
