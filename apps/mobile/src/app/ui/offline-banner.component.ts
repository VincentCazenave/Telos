import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { OfflineStore } from '../core/offline-store';
import { FR } from '../i18n/fr';

/** Petit bandeau au-dessus des onglets : hors ligne, envoi en cours, ou changement refusé. */
@Component({
  selector: 'telos-offline-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message(); as m) {
      <p class="banner" role="status" [class.warn]="store.dropped() > 0">
        <span>{{ m }}</span>
        @if (store.dropped() > 0) {
          <button type="button" (click)="store.dismissDropped()">{{ t.ok }}</button>
        } @else if (store.pending() > 0 && !store.syncing()) {
          <button type="button" (click)="store.flush()">{{ t.retry }}</button>
        }
      </p>
    }
  `,
  styles: `
    :host {
      position: fixed;
      left: 12px;
      right: 12px;
      bottom: calc(64px + env(safe-area-inset-bottom));
      z-index: 20;
      pointer-events: none;
    }
    .banner {
      pointer-events: auto;
      max-width: 520px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 8px 8px 14px;
      border-radius: 14px;
      background: var(--telos-text);
      color: var(--telos-bg);
      font-size: 13px;
      font-weight: 600;
      box-shadow: 0 6px 20px rgb(0 0 0 / 0.2);
      animation: slide 0.3s ease both;
    }
    button {
      min-height: 36px;
      min-width: 44px;
      padding: 0 12px;
      white-space: nowrap;
      flex: none;
      border: 0;
      border-radius: 10px;
      background: color-mix(in srgb, var(--telos-bg) 18%, transparent);
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    @keyframes slide {
      from {
        opacity: 0;
        translate: 0 12px;
      }
    }
  `,
})
export class OfflineBannerComponent {
  protected readonly store = inject(OfflineStore);
  protected readonly t = FR.offline;
  protected readonly message = computed(() => {
    const s = this.store;
    if (s.dropped() > 0) return this.t.dropped(s.dropped());
    if (s.syncing()) return this.t.syncing;
    if (s.offline()) return s.pending() > 0 ? this.t.offlinePending(s.pending()) : this.t.offline;
    if (s.pending() > 0) return this.t.pending(s.pending());
    return null;
  });
}
