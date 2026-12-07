import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { AuthService } from '../core/auth.service';
import { GUIDE_STEPS } from './guide-steps';

const SEEN_KEY = 'telos.guideSeen';

/**
 * Visite guidée de la première connexion, menée par le compagnon. Vue une fois
 * par compte sur ce téléphone ; on peut la relancer depuis le profil.
 */
@Injectable({ providedIn: 'root' })
export class GuideService {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly _index = signal<number | null>(null);

  readonly steps = GUIDE_STEPS;
  readonly index = this._index.asReadonly();
  readonly active = computed(() => this._index() !== null);
  readonly step = computed(() => {
    const i = this._index();
    return i === null ? null : (this.steps[i] ?? null);
  });
  readonly isLast = computed(() => this._index() === this.steps.length - 1);

  private key(): string | null {
    const id = this.auth.user()?.id;
    return id ? `${SEEN_KEY}.${id}` : null;
  }

  /** Lance la visite si ce compte ne l'a jamais vue. */
  async startIfNew(): Promise<boolean> {
    const key = this.key();
    if (!key || this.active()) return false;
    if ((await Preferences.get({ key })).value) return false;
    await this.start();
    return true;
  }

  /** La visite montre l'onglet Aujourd'hui : on s'y rend d'abord. */
  async start(): Promise<void> {
    if (!this.router.url.startsWith('/tabs/aujourdhui')) {
      await this.router.navigateByUrl('/tabs/aujourdhui');
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    this._index.set(0);
  }

  next(): void {
    const i = this._index();
    if (i === null) return;
    if (i >= this.steps.length - 1) void this.finish();
    else this._index.set(i + 1);
  }

  /** Fin ou « Passer » : la visite ne revient plus d'elle-même. */
  async finish(): Promise<void> {
    this._index.set(null);
    const key = this.key();
    if (key) await Preferences.set({ key, value: new Date().toISOString() });
  }
}
