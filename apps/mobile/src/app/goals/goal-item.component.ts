import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import type { Goal } from '@telos/shared';
import { addIcons } from 'ionicons';
import { checkmarkOutline, chevronForwardOutline } from 'ionicons/icons';
import { FR } from '../i18n/fr';

/** Une ligne d'objectif : case à cocher (44 px) et titre qui ouvre l'édition. */
@Component({
  selector: 'telos-goal-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonIcon],
  template: `
    <button
      type="button"
      class="check"
      role="checkbox"
      [attr.aria-checked]="goal().done"
      [attr.aria-label]="(goal().done ? t.uncheck : t.check) + ' : ' + goal().title"
      [class.done]="goal().done"
      (click)="toggled.emit(goal())"
    >
      @if (goal().done) {
        <ion-icon name="checkmark-outline" aria-hidden="true" />
      }
    </button>
    <button
      type="button"
      class="body"
      [attr.aria-label]="t.edit + ' : ' + goal().title + (goal().essential ? ', ' + essential : '')"
      (click)="opened.emit(goal())"
    >
      <span class="title" [class.done]="goal().done">{{ goal().title }}</span>
      @if (subtitle()) {
        <span class="sub">{{ subtitle() }}</span>
      }
    </button>
    @if (goal().essential) {
      <span class="star" aria-hidden="true">★</span>
    }
    <ion-icon class="chev" name="chevron-forward-outline" aria-hidden="true" />
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 52px;
    }
    button {
      font: inherit;
      color: inherit;
      background: none;
      border: 0;
      padding: 0;
      cursor: pointer;
    }
    .check {
      width: 44px;
      height: 44px;
      flex: none;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .check::before {
      content: '';
      position: absolute;
      inset: 10px;
      border-radius: 8px;
      border: 2px solid var(--telos-border);
      background: var(--telos-surface);
    }
    .check.done::before {
      border-color: var(--telos-primary);
      background: var(--telos-primary);
    }
    .check ion-icon {
      position: relative;
      color: var(--telos-on-primary);
      font-size: 18px;
    }
    .body {
      flex: 1;
      min-height: 44px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      text-align: left;
    }
    .title {
      font-size: 15px;
      font-weight: 600;
    }
    .title.done {
      text-decoration: line-through;
      color: var(--telos-text-muted);
    }
    .sub {
      font-size: 12px;
      color: var(--telos-text-muted);
    }
    .star {
      color: var(--telos-primary);
      font-size: 16px;
    }
    .chev {
      color: var(--telos-text-muted);
      font-size: 16px;
    }
  `,
})
export class GoalItemComponent {
  readonly goal = input.required<Goal>();
  readonly subtitle = input<string | null>(null);
  readonly toggled = output<Goal>();
  readonly opened = output<Goal>();
  protected readonly t = FR.goals;
  protected readonly essential = FR.goals.essentialMark;

  constructor() {
    addIcons({ checkmarkOutline, chevronForwardOutline });
  }
}
