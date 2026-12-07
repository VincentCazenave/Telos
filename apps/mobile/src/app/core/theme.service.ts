import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { isThemePreference, type ThemePreference } from '@telos/shared';

const KEY = 'telos.theme';
const DARK_CLASS = 'ion-palette-dark';

/** Thème clair / sombre : suit le système, ou forcé depuis le profil. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly preference = signal<ThemePreference>('system');

  constructor() {
    this.media?.addEventListener('change', (e) => this.systemDark.set(e.matches));
    effect(() => {
      const pref = this.preference();
      const dark = pref === 'dark' || (pref === 'system' && this.systemDark());
      this.document.documentElement.classList.toggle(DARK_CLASS, dark);
    });
  }

  async init(): Promise<void> {
    const saved = (await Preferences.get({ key: KEY })).value;
    if (isThemePreference(saved)) this.preference.set(saved);
  }

  async set(preference: ThemePreference): Promise<void> {
    this.preference.set(preference);
    await Preferences.set({ key: KEY, value: preference });
  }
}
