import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { type CompanionId, type Mood, MOOD_LABELS, MOODS } from '@telos/shared';
import { CompanionComponent } from '../companions/companion.component';
import { FR } from '../i18n/fr';

/**
 * Sélecteur d'humeur : les 5 états du compagnon choisi, avec libellé et couleur
 * (jamais la couleur seule).
 */
@Component({
  selector: 'telos-mood-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CompanionComponent],
  template: `
    <div class="row" role="radiogroup" [attr.aria-label]="t.label">
      @for (m of moods; track m) {
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="value() === m"
          [class.selected]="value() === m"
          (click)="value.set(m)"
        >
          <telos-companion [companion]="companion()" [mood]="m" [size]="44" still decorative />
          <span class="swatch" [style.background]="'var(--telos-mood-' + m + ')'"></span>
          <span class="label">{{ labels[m] }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    .row {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 6px;
    }
    button {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      min-height: 92px;
      padding: 6px 0;
      border-radius: 14px;
      border: 2px solid transparent;
      background: var(--telos-surface);
      color: var(--telos-text);
      font: inherit;
      cursor: pointer;
    }
    button {
      transition:
        background-color 0.2s ease,
        border-color 0.2s ease;
    }
    button.selected {
      border-color: var(--telos-primary);
      background: var(--telos-soft);
      animation: picked 0.35s cubic-bezier(0.3, 1.6, 0.5, 1);
    }
    @keyframes picked {
      0% {
        transform: scale(0.92);
      }
      60% {
        transform: scale(1.05);
      }
      100% {
        transform: scale(1);
      }
    }
    .swatch {
      width: 28px;
      height: 6px;
      border-radius: 3px;
    }
    .label {
      font-size: 11px;
      font-weight: 600;
    }
  `,
})
export class MoodPickerComponent {
  readonly companion = input.required<CompanionId>();
  readonly value = model<Mood | null>(null);
  protected readonly moods = MOODS;
  protected readonly labels = MOOD_LABELS;
  protected readonly t = FR.mood;
}
