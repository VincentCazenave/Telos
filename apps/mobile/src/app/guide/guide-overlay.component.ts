import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CompanionComponent } from '../companions/companion.component';
import { COMPANION_INFO } from '../companions/companions';
import { AuthService } from '../core/auth.service';
import { FR } from '../i18n/fr';
import { GuideService } from './guide.service';

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Marge autour de l'élément mis en lumière. */
const PAD = 6;

/**
 * Calque de la visite guidée : assombrit l'écran, découpe une fenêtre autour de
 * l'élément présenté et place la bulle du compagnon au-dessus ou en dessous.
 */
@Component({
  selector: 'telos-guide-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CompanionComponent],
  host: { '(window:resize)': 'measure()', '(document:keydown.escape)': 'skip()' },
  template: `
    @if (guide.step(); as step) {
      <div class="layer" [class.dim]="!box()">
        @if (box(); as b) {
          <div
            class="hole"
            aria-hidden="true"
            [style.top.px]="b.top"
            [style.left.px]="b.left"
            [style.width.px]="b.width"
            [style.height.px]="b.height"
          ></div>
        }
        <section
          class="card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-title"
          aria-describedby="guide-text"
          [class.above]="placement() === 'above'"
          [class.center]="placement() === 'center'"
          [style.top.px]="placement() === 'below' ? cardTop() : null"
          [style.bottom.px]="placement() === 'above' ? cardBottom() : null"
        >
          @if (companion(); as c) {
            <telos-companion
              class="avatar"
              [companion]="c.id"
              [mood]="guide.isLast() ? 5 : 4"
              [size]="56"
              decorative
            />
          }
          <div class="body">
            <p class="telos-caption count">
              {{ t.label }} · {{ t.step((guide.index() ?? 0) + 1, guide.steps.length) }}
            </p>
            <h2 id="guide-title" class="title" tabindex="-1" #title>{{ step.title }}</h2>
            <p id="guide-text" class="text">{{ text() }}</p>
          </div>
          <div class="actions">
            @if (!guide.isLast()) {
              <button type="button" class="skip" (click)="skip()">{{ t.skip }}</button>
            }
            <button type="button" class="next" (click)="guide.next()">
              {{ guide.isLast() ? t.done : t.next }}
            </button>
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    .layer {
      position: fixed;
      inset: 0;
      z-index: 30000;
    }
    .layer.dim {
      background: rgb(0 0 0 / 0.62);
    }
    .hole {
      position: absolute;
      border-radius: var(--telos-radius-card);
      box-shadow: 0 0 0 200vmax rgb(0 0 0 / 0.62);
      outline: 2px solid var(--telos-primary);
      transition:
        top 0.35s ease,
        left 0.35s ease,
        width 0.35s ease,
        height 0.35s ease;
      pointer-events: none;
    }
    .card {
      position: absolute;
      left: var(--telos-screen-margin);
      right: var(--telos-screen-margin);
      max-width: 420px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 4px 12px;
      padding: 16px;
      background: var(--telos-surface);
      color: var(--telos-text);
      border-radius: var(--telos-radius-card);
      box-shadow: 0 12px 32px rgb(0 0 0 / 0.25);
      animation: rise 0.3s ease both;
    }
    .card.center {
      top: 50%;
      transform: translateY(-50%);
      animation-name: fade;
    }
    .avatar {
      grid-row: span 2;
      align-self: start;
    }
    .count {
      margin: 0;
    }
    .title {
      font-family: var(--telos-font-display);
      font-size: 19px;
      margin: 2px 0 4px;
      outline: none;
    }
    .text {
      margin: 0;
      font-size: 15px;
      line-height: 1.45;
    }
    .actions {
      grid-column: 1 / -1;
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 8px;
    }
    button {
      min-height: 44px;
      padding: 0 16px;
      border-radius: var(--telos-radius-control);
      font: inherit;
      font-weight: 700;
      border: none;
      cursor: pointer;
    }
    .skip {
      background: transparent;
      color: var(--telos-text-muted);
    }
    .next {
      background: var(--telos-primary);
      color: var(--telos-on-primary);
    }
    @keyframes rise {
      from {
        opacity: 0;
        translate: 0 12px;
      }
    }
    @keyframes fade {
      from {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .hole,
      .card {
        transition: none;
        animation: none;
      }
    }
  `,
})
export class GuideOverlayComponent {
  protected readonly guide = inject(GuideService);
  private readonly auth = inject(AuthService);
  private readonly title = viewChild<ElementRef<HTMLElement>>('title');

  protected readonly t = FR.guide;
  protected readonly box = signal<Box | null>(null);
  protected readonly companion = computed(() => {
    const user = this.auth.user();
    return user ? COMPANION_INFO[user.companion] : null;
  });
  protected readonly text = computed(() => {
    const step = this.guide.step();
    const c = this.companion();
    if (!step) return '';
    if (step.text) return step.text;
    if (!c) return '';
    return this.guide.isLast() ? c.texts.guideEnd : c.texts.guideWelcome;
  });
  /** La bulle se met du côté où il y a le plus de place. */
  protected readonly placement = computed<'above' | 'below' | 'center'>(() => {
    const b = this.box();
    if (!b) return 'center';
    return b.top + b.height / 2 > window.innerHeight / 2 ? 'above' : 'below';
  });
  protected readonly cardTop = computed(() => {
    const b = this.box();
    return b ? b.top + b.height + 12 : 0;
  });
  protected readonly cardBottom = computed(() => {
    const b = this.box();
    return b ? window.innerHeight - b.top + 12 : 0;
  });

  constructor() {
    effect(() => {
      const step = this.guide.step();
      this.box.set(null);
      if (!step) return;
      void this.show(step.target);
    });
  }

  protected skip(): void {
    if (this.guide.active()) void this.guide.finish();
  }

  protected measure(): void {
    const target = this.guide.step()?.target;
    const el = target ? document.querySelector<HTMLElement>(target) : null;
    if (!el) {
      this.box.set(null);
      return;
    }
    // La fenêtre reste dans l'écran (les onglets touchent le bas).
    const r = el.getBoundingClientRect();
    const top = Math.max(r.top - PAD, 0);
    const left = Math.max(r.left - PAD, 0);
    const bottom = Math.min(r.bottom + PAD, window.innerHeight);
    const right = Math.min(r.right + PAD, window.innerWidth);
    this.box.set({ top, left, width: right - left, height: bottom - top });
  }

  /** Amène l'élément à l'écran, le mesure, puis donne le focus au titre de la bulle. */
  private async show(target: string | undefined): Promise<void> {
    const el = target ? document.querySelector<HTMLElement>(target) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight * 0.7) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
    }
    this.measure();
    queueMicrotask(() => this.title()?.nativeElement.focus());
  }
}
