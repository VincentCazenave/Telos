import {
  calendarDate,
  dayKeysIn,
  daysBetween,
  daysInMonth,
  horizonOfKey,
  isValidPeriodKey,
  nextPeriodKey,
  parentPeriodKey,
  periodKeyFor,
  previousPeriodKey,
  progressOf,
  shiftPeriodKey,
} from './period';

describe('periodKeyFor', () => {
  // 31 décembre 2026, 23 h 30 à Paris = 22 h 30 UTC
  const lateNewYearsEve = new Date('2026-12-31T22:30:00Z');

  it('calcule les clés dans le fuseau donné', () => {
    expect(periodKeyFor('day', lateNewYearsEve, 'Europe/Paris')).toBe('2026-12-31');
    expect(periodKeyFor('month', lateNewYearsEve, 'Europe/Paris')).toBe('2026-12');
    expect(periodKeyFor('year', lateNewYearsEve, 'Europe/Paris')).toBe('2026');
  });

  it('change de jour selon le fuseau', () => {
    expect(periodKeyFor('day', lateNewYearsEve, 'Asia/Tokyo')).toBe('2027-01-01');
    expect(periodKeyFor('year', lateNewYearsEve, 'Asia/Tokyo')).toBe('2027');
  });

  it('expose la date calendaire', () => {
    expect(calendarDate(lateNewYearsEve, 'UTC')).toEqual({ year: 2026, month: 12, day: 31 });
  });
});

describe('isValidPeriodKey / horizonOfKey', () => {
  it.each([
    ['year', '2026', true],
    ['month', '2026-12', true],
    ['day', '2026-12-07', true],
    ['day', '2028-02-29', true],
    ['day', '2026-02-29', false],
    ['day', '2026-04-31', false],
    ['month', '2026-13', false],
    ['month', '2026-1', false],
    ['year', '26', false],
    ['day', '2026-12-07T00:00', false],
  ] as const)('%s %s → %s', (horizon, key, expected) => {
    expect(isValidPeriodKey(horizon, key)).toBe(expected);
  });

  it("devine l'horizon d'une clé", () => {
    expect(horizonOfKey('2026')).toBe('year');
    expect(horizonOfKey('2026-12')).toBe('month');
    expect(horizonOfKey('2026-12-07')).toBe('day');
    expect(horizonOfKey('demain')).toBeNull();
  });
});

describe('parentPeriodKey', () => {
  it('remonte jour → mois → année', () => {
    expect(parentPeriodKey('2026-12-07')).toBe('2026-12');
    expect(parentPeriodKey('2026-12')).toBe('2026');
    expect(parentPeriodKey('2026')).toBeNull();
  });

  it('refuse une clé invalide', () => {
    expect(() => parentPeriodKey('2026-02-30')).toThrow(RangeError);
  });
});

describe('shiftPeriodKey', () => {
  it('passe les changements de mois et d’année', () => {
    expect(nextPeriodKey('2026-12-31')).toBe('2027-01-01');
    expect(previousPeriodKey('2027-03-01')).toBe('2027-02-28');
    expect(nextPeriodKey('2026-12')).toBe('2027-01');
    expect(previousPeriodKey('2026-01')).toBe('2025-12');
    expect(shiftPeriodKey('2026', -3)).toBe('2023');
    expect(shiftPeriodKey('2026-12-07', 30)).toBe('2027-01-06');
  });
});

describe('daysInMonth / dayKeysIn / daysBetween', () => {
  it('compte les jours des mois', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it('liste les jours d’un mois et d’une année', () => {
    const feb = dayKeysIn('2026-02');
    expect(feb).toHaveLength(28);
    expect(feb[0]).toBe('2026-02-01');
    expect(feb.at(-1)).toBe('2026-02-28');
    expect(dayKeysIn('2026')).toHaveLength(365);
    expect(dayKeysIn('2028')).toHaveLength(366);
    expect(dayKeysIn('2026-12-07')).toEqual(['2026-12-07']);
  });

  it('compte les jours entre deux dates', () => {
    expect(daysBetween('2026-12-07', '2026-12-07')).toBe(0);
    expect(daysBetween('2026-12-07', '2027-01-06')).toBe(30);
    expect(daysBetween('2027-01-06', '2026-12-07')).toBe(-30);
    expect(() => daysBetween('2026-12', '2026-12-07')).toThrow(RangeError);
  });
});

describe('progressOf', () => {
  it('arrondit le pourcentage', () => {
    expect(progressOf([{ done: true }, { done: true }, { done: false }])).toEqual({
      total: 3,
      done: 2,
      percent: 67,
    });
  });

  it('renvoie 0 % sans objectif', () => {
    expect(progressOf([])).toEqual({ total: 0, done: 0, percent: 0 });
  });
});
