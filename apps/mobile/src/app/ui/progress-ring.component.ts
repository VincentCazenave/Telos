import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const R = 32;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** Anneau de progression avec le pourcentage au centre. */
@Component({
  selector: 'telos-progress-ring',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      viewBox="0 0 76 76"
      [attr.width]="size()"
      [attr.height]="size()"
      role="img"
      [attr.aria-label]="clamped() + ' % atteints'"
    >
      <circle cx="38" cy="38" r="32" fill="none" class="track" stroke-width="8" />
      @if (clamped() > 0) {
        <circle
          cx="38"
          cy="38"
          r="32"
          fill="none"
          class="value"
          stroke-width="8"
          stroke-linecap="round"
          [attr.stroke-dasharray]="dash()"
          transform="rotate(-90 38 38)"
        />
      }
      <text x="38" y="44" text-anchor="middle" class="label">{{ clamped() }} %</text>
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      flex: none;
    }
    .track {
      stroke: var(--telos-track);
    }
    .value {
      stroke: var(--telos-primary);
      transition: stroke-dasharray 0.4s ease;
    }
    .label {
      font-family: var(--telos-font-display);
      font-weight: 700;
      font-size: 17px;
      fill: var(--telos-text);
    }
  `,
})
export class ProgressRingComponent {
  readonly percent = input(0);
  readonly size = input(76);
  protected readonly clamped = computed(() =>
    Math.max(0, Math.min(100, Math.round(this.percent()))),
  );
  protected readonly dash = computed(() => {
    const filled = (this.clamped() / 100) * CIRCUMFERENCE;
    return `${filled} ${CIRCUMFERENCE}`;
  });
}
