import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import type { Goal } from '@telos/shared';
import { addIcons } from 'ionicons';
import { chevronForwardOutline } from 'ionicons/icons';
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
        <svg class="tick" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5.5 12.8c1.6 1.2 2.9 2.7 4 4.4 2.4-4.6 5.2-8.1 9-10.6" />
        </svg>
      }
    </button>
    <button
      type="button"
      class="body"
      [attr.aria-label]="t.edit + ' : ' + goal().title + (goal().essential ? ', ' + essential : '')"
      (click)="opened.emit(goal())"
    >
      <span class="title" [class.done]="goal().done"
        ><span class="strike">{{ goal().title }}</span></span
      >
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
      /* Coins inégaux : une case tracée à la main. */
      border-radius: 9px 7px 10px 6px;
      border: 2px solid var(--telos-border);
      background: var(--telos-surface);
      transition:
        background-color 0.2s ease,
        border-color 0.2s ease;
    }
    .check.done::before {
      border-color: var(--telos-primary);
      background: var(--telos-primary);
      animation: pop 0.35s cubic-bezier(0.3, 1.6, 0.5, 1);
    }
    /* La coche se trace d'un geste. */
    .tick {
      position: relative;
      width: 20px;
      height: 20px;
      fill: none;
      stroke: var(--telos-on-primary);
      stroke-width: 2.6;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 22;
      animation: draw 0.35s ease-out 0.08s both;
    }
    @keyframes draw {
      from {
        stroke-dashoffset: 22;
      }
      to {
        stroke-dashoffset: 0;
      }
    }
    @keyframes pop {
      0% {
        transform: scale(0.7);
      }
      60% {
        transform: scale(1.15);
      }
      100% {
        transform: scale(1);
      }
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
    /* Le trait se dessine de gauche à droite quand on coche. */
    .title {
      transition: color 0.3s ease;
    }
    .title.done {
      color: var(--telos-text-muted);
    }
    /* En ligne, ligne par ligne : le trait suit le texte, même sur deux lignes. */
    .strike {
      background: linear-gradient(currentColor, currentColor) no-repeat 0 55% / 0 1.5px;
      -webkit-box-decoration-break: clone;
      box-decoration-break: clone;
      transition: background-size 0.3s ease;
    }
    .done .strike {
      background-size: 100% 1.5px;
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
    addIcons({ chevronForwardOutline });
  }
}
