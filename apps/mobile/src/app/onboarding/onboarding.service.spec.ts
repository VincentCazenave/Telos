import { TestBed } from '@angular/core/testing';
import { AuthService } from '../core/auth.service';
import { Clock } from '../core/clock';
import { GoalsApi } from '../core/goals.api';
import { ThemeService } from '../core/theme.service';
import { OnboardingService } from './onboarding.service';

describe('OnboardingService', () => {
  const register = jest.fn();
  const create = jest.fn();
  const social = jest.fn();

  beforeEach(() => {
    register.mockReset().mockResolvedValue({});
    create.mockReset().mockResolvedValue({});
    social.mockReset().mockResolvedValue({ user: {}, created: true });
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { register, social } },
        { provide: GoalsApi, useValue: { create } },
        { provide: ThemeService, useValue: { preference: () => 'dark' } },
        {
          provide: Clock,
          useValue: { now: () => new Date('2026-12-31T23:30:00Z'), timeZone: () => 'Europe/Paris' },
        },
      ],
    });
  });

  it('avance et recule entre les 5 étapes sans en sortir', () => {
    const flow = TestBed.inject(OnboardingService);
    flow.back();
    expect(flow.step()).toBe(1);
    for (let i = 0; i < 10; i += 1) flow.next();
    expect(flow.step()).toBe(5);
  });

  it('calcule l’année dans le fuseau du téléphone', () => {
    // 23 h 30 UTC le 31 décembre = 0 h 30 le 1er janvier à Paris.
    expect(TestBed.inject(OnboardingService).currentYear()).toBe('2027');
  });

  it('crée le compte avec les choix, puis le premier objectif annuel', async () => {
    const flow = TestBed.inject(OnboardingService);
    flow.companion.set('lumi');
    flow.firstGoal.set('  Courir un semi  ');
    flow.remindersEnabled.set(true);

    await expect(flow.finish({ email: 'a@b.fr', password: 'motdepasse' })).resolves.toEqual({
      goalFailed: false,
    });
    expect(register).toHaveBeenCalledWith({
      email: 'a@b.fr',
      password: 'motdepasse',
      companion: 'lumi',
      theme: 'dark',
      reminders: { dayAt: '18:00', eveningAt: '21:00', monthEnabled: false },
      timezone: 'Europe/Paris',
    });
    expect(create).toHaveBeenCalledWith({
      title: 'Courir un semi',
      horizon: 'year',
      periodKey: '2027',
    });
    expect(flow.step()).toBe(1);
  });

  it('sans rappels ni objectif : rappels coupés, aucun objectif créé', async () => {
    const flow = TestBed.inject(OnboardingService);
    await flow.finish({ email: 'a@b.fr', password: 'motdepasse' });
    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({ reminders: { dayAt: null, eveningAt: null, monthEnabled: false } }),
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('si l’objectif échoue, le compte reste créé', async () => {
    create.mockRejectedValue(new Error('réseau'));
    const flow = TestBed.inject(OnboardingService);
    flow.firstGoal.set('Lire 24 livres');
    await expect(flow.finish({ email: 'a@b.fr', password: 'motdepasse' })).resolves.toEqual({
      goalFailed: true,
    });
  });

  it('si l’inscription échoue, l’erreur remonte et les choix sont gardés', async () => {
    register.mockRejectedValue(new Error('409'));
    const flow = TestBed.inject(OnboardingService);
    flow.firstGoal.set('Méditer');
    flow.next();
    await expect(flow.finish({ email: 'a@b.fr', password: 'motdepasse' })).rejects.toThrow('409');
    expect(flow.firstGoal()).toBe('Méditer');
    expect(flow.step()).toBe(2);
  });

  it('avec Google ou Apple : envoie le profil, puis le premier objectif', async () => {
    const flow = TestBed.inject(OnboardingService);
    flow.companion.set('tico');
    flow.firstGoal.set('Courir');
    await expect(flow.finishWith('google', 'jeton')).resolves.toEqual({ goalFailed: false });
    expect(social).toHaveBeenCalledWith(
      'google',
      'jeton',
      expect.objectContaining({ companion: 'tico' }),
    );
    expect(create).toHaveBeenCalled();
  });

  it('compte Google déjà existant : pas de premier objectif ajouté', async () => {
    social.mockResolvedValue({ user: {}, created: false });
    const flow = TestBed.inject(OnboardingService);
    flow.firstGoal.set('Courir');
    await expect(flow.finishWith('apple', 'jeton')).resolves.toEqual({ goalFailed: false });
    expect(create).not.toHaveBeenCalled();
  });
});
