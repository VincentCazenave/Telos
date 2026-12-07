import {
  clampToPresent,
  currentPeriodKey,
  dayChoiceOf,
  isPastPeriod,
  upcomingPeriods,
} from './period-options';

const TODAY = '2026-12-07';

describe('période d’un objectif', () => {
  it('donne la période en cours pour chaque horizon', () => {
    expect(currentPeriodKey('day', TODAY)).toBe('2026-12-07');
    expect(currentPeriodKey('month', TODAY)).toBe('2026-12');
    expect(currentPeriodKey('year', TODAY)).toBe('2026');
  });

  it('repère les périodes passées', () => {
    expect(isPastPeriod('2026-12-06', 'day', TODAY)).toBe(true);
    expect(isPastPeriod('2026-12-07', 'day', TODAY)).toBe(false);
    expect(isPastPeriod('2026-11', 'month', TODAY)).toBe(true);
    expect(isPastPeriod('2026-12', 'month', TODAY)).toBe(false);
    expect(isPastPeriod('2025', 'year', TODAY)).toBe(true);
    expect(isPastPeriod('2027', 'year', TODAY)).toBe(false);
  });

  it('ramène une période passée à la période en cours', () => {
    expect(clampToPresent('2026-10', 'month', TODAY)).toBe('2026-12');
    expect(clampToPresent('2027-02', 'month', TODAY)).toBe('2027-02');
    expect(clampToPresent('2026-12-01', 'day', TODAY)).toBe('2026-12-07');
  });

  it('propose 12 mois à partir du mois en cours, en passant l’année', () => {
    const months = upcomingPeriods('month', TODAY);
    expect(months).toHaveLength(12);
    expect(months[0]).toBe('2026-12');
    expect(months[1]).toBe('2027-01');
    expect(months[11]).toBe('2027-11');
  });

  it('va jusqu’à la période choisie si elle est plus loin', () => {
    const months = upcomingPeriods('month', TODAY, '2028-03');
    expect(months.at(-1)).toBe('2028-03');
    expect(upcomingPeriods('year', TODAY)).toEqual(['2026', '2027', '2028', '2029', '2030']);
  });

  it('reconnaît aujourd’hui, demain et les autres dates', () => {
    expect(dayChoiceOf('2026-12-07', TODAY)).toBe('today');
    expect(dayChoiceOf('2026-12-08', TODAY)).toBe('tomorrow');
    expect(dayChoiceOf('2026-12-24', TODAY)).toBe('other');
  });
});
