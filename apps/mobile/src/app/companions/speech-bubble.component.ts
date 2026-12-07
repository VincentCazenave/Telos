import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { CompanionId, Mood } from '@telos/shared';
import { CompanionComponent } from './companion.component';

/** Le compagnon qui parle : avatar + bulle. */
@Component({
  selector: 'telos-speech-bubble',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CompanionComponent],
  template: `
    <telos-companion [companion]="companion()" [mood]="mood()" [size]="size()" decorative />
    <p class="bubble" aria-live="polite">{{ text() }}</p>
  `,
  styles: `
    :host {
      display: flex;
      align-items: flex-end;
      gap: 10px;
    }
    .bubble {
      flex: 1;
      margin: 0;
      background: var(--telos-surface);
      border: 1px solid var(--telos-border);
      border-radius: 18px 16px 18px 14px;
      padding: 10px 12px;
      font-size: 15px;
      line-height: 1.4;
      color: var(--telos-text);
      position: relative;
    }
    /* Queue de la bulle, tournée vers le compagnon. */
    .bubble::before {
      content: '';
      position: absolute;
      left: -7px;
      bottom: 16px;
      width: 12px;
      height: 12px;
      background: inherit;
      border-left: 1px solid var(--telos-border);
      border-bottom: 1px solid var(--telos-border);
      transform: rotate(45deg) skew(8deg, 8deg);
    }
  `,
})
export class SpeechBubbleComponent {
  readonly companion = input.required<CompanionId>();
  readonly text = input.required<string>();
  readonly mood = input<Mood>(3);
  readonly size = input(56);
}
