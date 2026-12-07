import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
  untracked,
} from '@angular/core';
import { type CompanionId, type Mood, MOOD_LABELS } from '@telos/shared';
import {
  BODIES,
  CHEEK_COLOR,
  FACE_COLOR,
  POSES,
  SPARKLES_COLOR,
  SPARKLES_PATH,
  TEAR_COLOR,
  TEAR_PATH,
} from './companion-art';
import { companionInfo } from './companions';

/**
 * Le compagnon, dessiné en SVG. Sa silhouette change avec l'humeur (1 à 5),
 * il respire et cligne des yeux au repos, et sautille quand on appelle `cheer()`.
 * Les animations s'arrêtent si le téléphone demande de réduire les animations.
 */
@Component({
  selector: 'telos-companion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    '[class.still]': 'still()',
    '[class.mood-low]': 'mood() <= 2',
    '[class.cheering]': 'cheering()',
    '[class.morphing]': 'morphing()',
  },
  template: `
    <svg
      viewBox="0 0 120 120"
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.role]="decorative() ? null : 'img'"
      [attr.aria-label]="decorative() ? null : label()"
      [attr.aria-hidden]="decorative() ? 'true' : null"
    >
      <ellipse
        class="shadow"
        cx="60"
        cy="116"
        [attr.rx]="pose().shadowRx"
        ry="3"
        [attr.fill]="face"
        opacity="0.12"
      />
      <g [attr.transform]="pose().transform || null">
        <g class="body">
          @for (s of body(); track $index) {
            @switch (s.kind) {
              @case ('path') {
                <path
                  [attr.d]="s.d"
                  [attr.fill]="s.fill ?? 'none'"
                  [attr.stroke]="s.stroke ?? null"
                  [attr.stroke-width]="s.strokeWidth ?? null"
                  [attr.opacity]="s.opacity ?? null"
                  stroke-linecap="round"
                  [class.glow]="s.glow"
                />
              }
              @case ('ellipse') {
                <ellipse
                  [attr.cx]="s.cx"
                  [attr.cy]="s.cy"
                  [attr.rx]="s.rx"
                  [attr.ry]="s.ry"
                  [attr.fill]="s.fill"
                  [attr.opacity]="s.opacity ?? null"
                  [attr.transform]="
                    s.rotate ? 'rotate(' + s.rotate + ' ' + s.cx + ' ' + s.cy + ')' : null
                  "
                  [class.glow]="s.glow"
                />
              }
              @case ('circle') {
                <circle
                  [attr.cx]="s.cx"
                  [attr.cy]="s.cy"
                  [attr.r]="s.r"
                  [attr.fill]="s.fill"
                  [attr.opacity]="s.opacity ?? null"
                  [class.glow]="s.glow"
                />
              }
              @case ('rect') {
                <rect
                  [attr.x]="s.x"
                  [attr.y]="s.y"
                  [attr.width]="s.width"
                  [attr.height]="s.height"
                  [attr.rx]="s.rx"
                  [attr.fill]="s.fill"
                />
              }
              @case ('line') {
                <line
                  [attr.x1]="s.x1"
                  [attr.y1]="s.y1"
                  [attr.x2]="s.x2"
                  [attr.y2]="s.y2"
                  [attr.stroke]="s.stroke"
                  [attr.stroke-width]="s.strokeWidth"
                  stroke-linecap="round"
                />
              }
            }
          }
          <circle cx="40" cy="84" r="5" [attr.fill]="cheek" opacity="0.45" />
          <circle cx="80" cy="84" r="5" [attr.fill]="cheek" opacity="0.45" />
          <g class="eyes">
            <ellipse cx="50" cy="72" rx="4.5" [attr.ry]="pose().eyeRy" [attr.fill]="face" />
            <ellipse cx="70" cy="72" rx="4.5" [attr.ry]="pose().eyeRy" [attr.fill]="face" />
          </g>
          <path
            [attr.d]="pose().mouth"
            [attr.stroke]="face"
            stroke-width="3"
            stroke-linecap="round"
            [attr.fill]="pose().mouthFilled ? face : 'none'"
          />
        </g>
      </g>
      @if (pose().tear && companion() !== 'nuee') {
        <path class="tear" [attr.d]="tearPath" [attr.fill]="tearColor" />
      }
      @if (pose().sparkles) {
        <path class="sparkles" [attr.d]="sparklesPath" [attr.fill]="sparklesColor" />
      }
    </svg>
    @if (cheering() && !still()) {
      <span class="burst" aria-hidden="true">
        @for (p of particles; track $index) {
          <i [style.--a.deg]="p" [style.background]="accent()"></i>
        }
      </span>
    }
  `,
  styles: `
    :host {
      display: inline-block;
      flex: none;
      position: relative;
    }
    /* Changement d'humeur : la nouvelle silhouette arrive avec un rebond. */
    :host(.morphing) .body {
      animation: morph 0.45s cubic-bezier(0.3, 1.5, 0.5, 1);
    }
    /* Éclats autour du compagnon quand il se réjouit. */
    .burst {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    .burst i {
      position: absolute;
      left: 50%;
      top: 55%;
      width: 7px;
      height: 7px;
      margin: -3.5px;
      border-radius: 50%;
      animation: burst 0.6s ease-out forwards;
    }
    @keyframes burst {
      from {
        transform: rotate(var(--a)) translateY(0) scale(1);
        opacity: 1;
      }
      to {
        transform: rotate(var(--a)) translateY(-70%) scale(0.3);
        opacity: 0;
      }
    }
    @keyframes morph {
      0% {
        transform: scale(0.82, 1.12);
      }
      55% {
        transform: scale(1.08, 0.94);
      }
      100% {
        transform: scale(1, 1);
      }
    }
    svg {
      display: block;
      overflow: visible;
    }
    .body {
      transform-box: view-box;
      transform-origin: 60px 114px;
      animation: breathe 3.2s ease-in-out infinite;
    }
    :host(.mood-low) .body {
      animation-duration: 4.6s;
    }
    .eyes {
      transform-box: view-box;
      transform-origin: 60px 72px;
      animation: blink 5s infinite;
    }
    .glow {
      animation: glow 2.4s ease-in-out infinite;
    }
    .sparkles {
      transform-box: fill-box;
      transform-origin: center;
      animation: twinkle 1.8s ease-in-out infinite;
    }
    .tear {
      animation: tear 3s ease-in infinite;
    }
    :host(.cheering) .body {
      animation: bounce 0.6s cubic-bezier(0.3, 1.6, 0.5, 1);
    }
    :host(.still) .body,
    :host(.still) .eyes,
    :host(.still) .glow,
    :host(.still) .sparkles,
    :host(.still) .tear {
      animation: none;
    }
    @keyframes breathe {
      0%,
      100% {
        transform: scale(1, 1);
      }
      50% {
        transform: scale(1.015, 0.975);
      }
    }
    @keyframes blink {
      0%,
      92%,
      100% {
        transform: scaleY(1);
      }
      95% {
        transform: scaleY(0.1);
      }
    }
    @keyframes glow {
      0%,
      100% {
        opacity: 1;
      }
      50% {
        opacity: 0.7;
      }
    }
    @keyframes twinkle {
      0%,
      100% {
        transform: scale(1);
        opacity: 1;
      }
      50% {
        transform: scale(0.8);
        opacity: 0.6;
      }
    }
    @keyframes tear {
      0%,
      60% {
        transform: translateY(0);
        opacity: 1;
      }
      100% {
        transform: translateY(14px);
        opacity: 0;
      }
    }
    @keyframes bounce {
      0% {
        transform: translateY(0) scale(1, 1);
      }
      30% {
        transform: translateY(-14px) scale(0.95, 1.06);
      }
      60% {
        transform: translateY(0) scale(1.06, 0.94);
      }
      100% {
        transform: translateY(0) scale(1, 1);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .body,
      .eyes,
      .glow,
      .sparkles,
      .tear,
      .burst {
        animation: none !important;
      }
      .burst {
        display: none;
      }
    }
  `,
})
export class CompanionComponent {
  readonly companion = input.required<CompanionId>();
  readonly mood = input<Mood>(3);
  readonly size = input(64);
  /** Pas d'animation (listes, petites tailles). */
  readonly still = input(false, { transform: booleanAttribute });
  /** Image décorative : masquée aux lecteurs d'écran (le nom est déjà écrit à côté). */
  readonly decorative = input(false, { transform: booleanAttribute });

  protected readonly cheering = signal(false);
  protected readonly morphing = signal(false);
  /** Directions des éclats, en degrés. */
  protected readonly particles = [0, 60, 120, 180, 240, 300];
  protected readonly accent = computed(() => `var(--telos-accent-${this.companion()})`);
  protected readonly body = computed(() => BODIES[this.companion()][this.mood()]);
  protected readonly pose = computed(() => POSES[this.mood()]);
  protected readonly label = computed(
    () =>
      `${companionInfo(this.companion()).name}, humeur ${MOOD_LABELS[this.mood()].toLowerCase()}`,
  );

  protected readonly face = FACE_COLOR;
  protected readonly cheek = CHEEK_COLOR;
  protected readonly tearPath = TEAR_PATH;
  protected readonly tearColor = TEAR_COLOR;
  protected readonly sparklesPath = SPARKLES_PATH;
  protected readonly sparklesColor = SPARKLES_COLOR;

  constructor() {
    // Rebond à chaque changement d'humeur, pas au premier affichage.
    let first = true;
    effect(() => {
      this.mood();
      if (first) {
        first = false;
        return;
      }
      if (untracked(this.still)) return;
      this.morphing.set(false);
      requestAnimationFrame(() => {
        this.morphing.set(true);
        setTimeout(() => this.morphing.set(false), 480);
      });
    });
  }

  /** Petit saut de joie (objectif coché, étape franchie). */
  cheer(): void {
    this.cheering.set(false);
    requestAnimationFrame(() => {
      this.cheering.set(true);
      setTimeout(() => this.cheering.set(false), 650);
    });
  }
}
