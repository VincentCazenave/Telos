import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Barre de progression (0 à 100), annoncée en pourcentage. */
@Component({
  selector: 'telos-progress-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'clamped()',
    '[attr.aria-label]': 'label() || null',
    '[style.height.px]': 'height()',
  },
  template: `<span class="fill" [style.width.%]="clamped()"></span>`,
  styles: `
    :host {
      display: block;
      border-radius: 999px;
      background: var(--telos-track);
      overflow: hidden;
    }
    .fill {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--telos-primary);
      transition: width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
  `,
})
export class ProgressBarComponent {
  readonly percent = input(0);
  readonly height = input(8);
  readonly label = input('');
  protected readonly clamped = computed(() =>
    Math.max(0, Math.min(100, Math.round(this.percent()))),
  );
}
