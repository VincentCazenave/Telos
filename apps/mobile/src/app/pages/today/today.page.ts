import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonContent } from '@ionic/angular';
import { FR } from '../../i18n/fr';

@Component({
  selector: 'telos-today',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent],
  template: `
    <ion-content class="telos-page">
      <h1 class="telos-screen-title">{{ title }}</h1>
      <p class="telos-caption">{{ placeholder }}</p>
    </ion-content>
  `,
})
export class TodayPage {
  protected readonly title = FR.tabs.today;
  protected readonly placeholder = FR.placeholders.today;
}
