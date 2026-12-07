import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { PeriodGoalsPage } from '../../goals/period-goals.page';

@Component({
  selector: 'telos-month',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PeriodGoalsPage],
  template: `<telos-period-goals horizon="month" />`,
})
export class MonthPage {
  private readonly view = viewChild.required(PeriodGoalsPage);

  ionViewWillEnter(): void {
    this.view().ionViewWillEnter();
  }
}
