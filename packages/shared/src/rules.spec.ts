import { correlationsAvailability } from './correlations';
import {
  isCompanionId,
  isHorizon,
  isMood,
  isThemePreference,
  MOOD_LABELS,
  PARENT_HORIZON,
} from './enums';
import { dailyGoalsStatus, LIMITS } from './limits';

describe('dailyGoalsStatus', () => {
  it('prévient au-delà du seuil et bloque au plafond', () => {
    expect(dailyGoalsStatus(0)).toBe('ok');
    expect(dailyGoalsStatus(LIMITS.dailyGoalsWarningThreshold - 1)).toBe('ok');
    expect(dailyGoalsStatus(LIMITS.dailyGoalsWarningThreshold)).toBe('warning');
    expect(dailyGoalsStatus(LIMITS.dailyGoalsMax - 1)).toBe('warning');
    expect(dailyGoalsStatus(LIMITS.dailyGoalsMax)).toBe('full');
  });
});

describe('correlationsAvailability', () => {
  it('reste verrouillé sans humeur saisie', () => {
    expect(correlationsAvailability(null, '2026-12-07')).toEqual({
      unlocked: false,
      daysRemaining: 60,
    });
  });

  it('compte les jours restants puis débloque à 60 jours', () => {
    expect(correlationsAvailability('2026-12-07', '2026-12-17')).toEqual({
      unlocked: false,
      daysRemaining: 50,
    });
    expect(correlationsAvailability('2026-12-07', '2027-02-05')).toEqual({
      unlocked: true,
      daysRemaining: 0,
    });
  });
});

describe('enums', () => {
  it('relie les horizons', () => {
    expect(PARENT_HORIZON.day).toBe('month');
    expect(PARENT_HORIZON.month).toBe('year');
    expect(PARENT_HORIZON.year).toBeNull();
  });

  it('valide les valeurs reçues', () => {
    expect(isHorizon('week')).toBe(false);
    expect(isHorizon('day')).toBe(true);
    expect(isMood(0)).toBe(false);
    expect(isMood(5)).toBe(true);
    expect(isCompanionId('tico')).toBe(true);
    expect(isCompanionId('pic')).toBe(false);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('bleu')).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });

  it('a un libellé par humeur', () => {
    expect(Object.keys(MOOD_LABELS)).toHaveLength(5);
    expect(MOOD_LABELS[3]).toBe('Neutre');
  });
});
