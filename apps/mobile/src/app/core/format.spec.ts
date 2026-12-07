import { formatPeriod, monthName } from './format';

describe('formatPeriod', () => {
  it('écrit un jour, un mois, une année en français', () => {
    expect(formatPeriod('2026-12-07', 'day')).toBe('Lundi 7 décembre');
    expect(formatPeriod('2026-12', 'month')).toBe('Décembre 2026');
    expect(formatPeriod('2027', 'year')).toBe('2027');
    expect(monthName('2027-02')).toBe('février');
  });
});
