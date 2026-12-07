import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PeriodGoalsPage } from '../../goals/period-goals.page';
import { FR } from '../../i18n/fr';

@Component({
  selector: 'telos-year',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PeriodGoalsPage, RouterLink],
  template: `
    <telos-period-goals #view horizon="year">
      <a
        class="telos-card moods"
        routerLink="/tabs/annee/humeurs"
        [queryParams]="{ annee: view.periodKey() }"
      >
        <span class="title">{{ t.yearCard }}</span>
        <span class="link">{{ t.open }}</span>
      </a>
      <a class="telos-card moods" routerLink="/tabs/annee/correlations">
        <span class="title">{{ c.card }}</span>
        <span class="link">{{ t.open }}</span>
      </a>
    </telos-period-goals>
  `,
  styles: `
    .moods {
      display: flex;
      justify-content: space-between;
      align-items: center;
      min-height: 56px;
      margin-top: var(--telos-gap);
      color: var(--telos-text);
      text-decoration: none;
    }
    .title {
      font-weight: 700;
    }
    .link {
      color: var(--telos-primary);
      font-weight: 700;
    }
  `,
})
export class YearPage {
  protected readonly t = FR.moods;
  protected readonly c = FR.correlations;
  private readonly view = viewChild.required(PeriodGoalsPage);

  ionViewWillEnter(): void {
    this.view().ionViewWillEnter();
  }
}
