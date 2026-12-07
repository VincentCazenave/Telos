import { computeCorrelations, type DayGoalStats, weekdayOf } from './correlations';
import type { Mood } from './enums';
import { shiftPeriodKey } from './period';

/** n jours consécutifs à partir du lundi 2026-01-05. */
function days(n: number): string[] {
  return Array.from({ length: n }, (_, i) => shiftPeriodKey('2026-01-05', i));
}

describe('weekdayOf', () => {
  it('commence la semaine le lundi', () => {
    expect(weekdayOf('2026-01-05')).toBe(0);
    expect(weekdayOf('2026-01-11')).toBe(6);
  });
});

describe('computeCorrelations', () => {
  it('ne compare rien sans assez de jours', () => {
    const c = computeCorrelations([{ date: '2026-01-05', mood: 4 }], []);
    expect(c.days).toBe(1);
    expect(c.averageMood).toBe(4);
    expect(c.allDone).toBeNull();
    expect(c.coefficient).toBeNull();
    expect(c.weekdays.every((w) => w === null)).toBe(true);
  });

  it('montre une meilleure humeur les jours où tout est coché', () => {
    const keys = days(20);
    // Un jour sur deux : tout coché et humeur 5 ; sinon 1 sur 3 et humeur 2.
    const goals: DayGoalStats[] = keys.map((date, i) =>
      i % 2 === 0 ? { date, total: 2, done: 2 } : { date, total: 3, done: 1 },
    );
    const entries = keys.map((date, i) => ({ date, mood: (i % 2 === 0 ? 5 : 2) as Mood }));
    const c = computeCorrelations(entries, goals);
    expect(c.allDone).toEqual({ with: 5, without: 2, withDays: 10, withoutDays: 10, delta: 3 });
    expect(c.coefficient).toBe(1);
    // Le lendemain d'un jour « tout coché » est un jour à 2.
    expect(c.nextDay?.with).toBe(2);
    expect(c.nextDay?.without).toBe(5);
    expect(c.withGoals).toBeNull(); // aucun jour sans objectif
  });

  it('compare les jours chargés et les jours sans objectif', () => {
    const keys = days(21);
    const goals: DayGoalStats[] = keys.slice(0, 14).map((date, i) => ({
      date,
      total: i < 7 ? 8 : 2,
      done: 1,
    }));
    const entries = keys.map((date, i) => ({ date, mood: (i < 7 ? 2 : i < 14 ? 4 : 3) as Mood }));
    const c = computeCorrelations(entries, goals);
    expect(c.overload).toMatchObject({ with: 2, without: 4, delta: -2 });
    expect(c.withGoals).toMatchObject({ with: 3, without: 3, withDays: 14, withoutDays: 7 });
    expect(c.weekdays).toEqual([3, 3, 3, 3, 3, 3, 3]);
  });
});
