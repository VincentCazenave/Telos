import { bestAndWorstDay, decimal, SAMPLE, strengthOf, verdictOf } from './correlations-view';

describe('correlations-view', () => {
  it('écrit les décimales à la française', () => {
    expect(decimal(3.5)).toBe('3,5');
    expect(decimal(4)).toBe('4,0');
  });

  it('juge les écarts et les coefficients', () => {
    expect(verdictOf({ ...SAMPLE.allDone!, delta: 0.3 })).toBe('better');
    expect(verdictOf({ ...SAMPLE.allDone!, delta: -0.5 })).toBe('worse');
    expect(verdictOf({ ...SAMPLE.allDone!, delta: 0.1 })).toBe('same');
    expect(strengthOf(0.6)).toBe('strong');
    expect(strengthOf(-0.35)).toBe('moderate');
    expect(strengthOf(0.15)).toBe('weak');
    expect(strengthOf(0.02)).toBe('none');
  });

  it('trouve le meilleur et le pire jour', () => {
    expect(bestAndWorstDay(SAMPLE)).toEqual({ best: 5, worst: 0 });
    expect(
      bestAndWorstDay({ ...SAMPLE, weekdays: [3, null, null, null, null, null, null] }),
    ).toBeNull();
  });
});
