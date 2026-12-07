import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const root = (): DOMTokenList => document.documentElement.classList;

  beforeEach(() => {
    localStorage.clear();
    root().remove('ion-palette-dark');
  });

  it('applique le thème sombre forcé, puis revient au clair', async () => {
    const theme = TestBed.inject(ThemeService);
    await theme.set('dark');
    TestBed.tick();
    expect(root().contains('ion-palette-dark')).toBe(true);
    await theme.set('light');
    TestBed.tick();
    expect(root().contains('ion-palette-dark')).toBe(false);
  });

  it('suit le système par défaut (clair sans matchMedia)', () => {
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();
    expect(theme.preference()).toBe('system');
    expect(root().contains('ion-palette-dark')).toBe(false);
  });

  it('retrouve le choix enregistré', async () => {
    await TestBed.inject(ThemeService).set('dark');
    TestBed.resetTestingModule();
    const fresh = TestBed.inject(ThemeService);
    await fresh.init();
    expect(fresh.preference()).toBe('dark');
  });
});
