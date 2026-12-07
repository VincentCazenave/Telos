import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { wrapAvailable } from '@telos/shared';
import { Today } from '../../core/today';
import { PeriodGoalsPage } from '../../goals/period-goals.page';
import { FR } from '../../i18n/fr';

@Component({
  selector: 'telos-year',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PeriodGoalsPage, RouterLink],
  template: `
    <telos-period-goals #view horizon="year">
      @if (wrapOpen(view.periodKey())) {
        <a class="telos-card wrap" [routerLink]="['/wrap', view.periodKey()]">
          <span>
            <span class="title">{{ w.card(view.periodKey()) }}</span>
            <span class="hint">{{ w.cardHint }}</span>
          </span>
          <span class="link">{{ t.open }}</span>
        </a>
      }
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
    .wrap {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      min-height: 64px;
      margin-top: var(--telos-gap);
      background: var(--telos-primary);
      border-color: var(--telos-primary);
      color: var(--telos-on-primary);
      text-decoration: none;
    }
    .wrap .link {
      color: var(--telos-on-primary);
    }
    .wrap .hint {
      display: block;
      font-size: 14px;
      margin-top: 2px;
    }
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
  protected readonly w = FR.wrap;
  private readonly today = inject(Today);

  /** Le wrap d'une année s'ouvre le 1er décembre. */
  protected wrapOpen(year: string): boolean {
    return wrapAvailable(year, this.today.key('day'));
  }
  private readonly view = viewChild.required(PeriodGoalsPage);

  ionViewWillEnter(): void {
    this.view().ionViewWillEnter();
  }
}
