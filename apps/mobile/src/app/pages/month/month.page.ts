import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton } from '@ionic/angular';
import { PeriodGoalsPage } from '../../goals/period-goals.page';
import { FR } from '../../i18n/fr';

@Component({
  selector: 'telos-month',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PeriodGoalsPage, IonButton, RouterLink],
  template: `
    <telos-period-goals #view horizon="month">
      <ion-button
        class="review"
        expand="block"
        fill="outline"
        [routerLink]="['/tabs/mois/bilan', view.periodKey()]"
      >
        {{ cta }}
      </ion-button>
    </telos-period-goals>
  `,
  styles: `
    .review {
      margin-top: var(--telos-gap);
    }
  `,
})
export class MonthPage {
  protected readonly cta = FR.review.cta;
  private readonly view = viewChild.required(PeriodGoalsPage);

  ionViewWillEnter(): void {
    this.view().ionViewWillEnter();
  }
}
