import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { AuthService } from '../core/auth.service';
import { GUIDE_STEPS } from './guide-steps';
import { GuideService } from './guide.service';

describe('GuideService', () => {
  const user = signal<{ id: string } | null>({ id: 'u1' });
  let guide: GuideService;

  beforeEach(async () => {
    await Preferences.clear();
    user.set({ id: 'u1' });
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { user } }],
    });
    guide = TestBed.inject(GuideService);
    jest.spyOn(TestBed.inject(Router), 'url', 'get').mockReturnValue('/tabs/aujourdhui');
  });

  it('démarre à la première connexion, puis plus jamais pour ce compte', async () => {
    expect(await guide.startIfNew()).toBe(true);
    expect(guide.index()).toBe(0);
    for (let i = 0; i < GUIDE_STEPS.length; i += 1) guide.next();
    await Promise.resolve();
    expect(guide.active()).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(await guide.startIfNew()).toBe(false);
  });

  it('« Passer » compte comme vue ; un autre compte la verra', async () => {
    await guide.startIfNew();
    await guide.finish();
    expect(await guide.startIfNew()).toBe(false);
    user.set({ id: 'u2' });
    expect(await guide.startIfNew()).toBe(true);
  });

  it('se relance à la demande depuis le profil', async () => {
    await guide.startIfNew();
    await guide.finish();
    await guide.start();
    expect(guide.step()?.title).toBe(GUIDE_STEPS[0]?.title);
    expect(guide.isLast()).toBe(false);
  });

  it('chaque étape avec une cible a un texte', () => {
    for (const step of GUIDE_STEPS.filter((s) => s.target)) expect(step.text).not.toBe('');
  });
});
