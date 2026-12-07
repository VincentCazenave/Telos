import type { Mood } from './enums';
import { shiftPeriodKey } from './period';
import type { DayEntry, Goal, MonthReview, YearData } from './types';
import { computeWrap, daysInYear, wrapAvailable } from './wrap';

let n = 0;
const goal = (o: Partial<Goal> & Pick<Goal, 'horizon' | 'periodKey'>): Goal => ({
  id: `g${n++}`,
  userId: 'u',
  title: 'x',
  done: false,
  essential: false,
  order: 0,
  createdAt: '',
  updatedAt: '',
  ...o,
});
const day = (date: string, mood: Mood): DayEntry => ({
  id: date,
  userId: 'u',
  date,
  mood,
  source: 'manual',
  createdAt: '',
  updatedAt: '',
});
const review = (month: string, plus: string[]): MonthReview => ({
  id: month,
  userId: 'u',
  month,
  plus,
  minus: [],
  createdAt: '',
  updatedAt: '',
});

describe('wrapAvailable', () => {
  it('ouvre le 1er décembre', () => {
    expect(wrapAvailable('2026', '2026-11-30')).toBe(false);
    expect(wrapAvailable('2026', '2026-12-01')).toBe(true);
    expect(wrapAvailable('2025', '2026-03-01')).toBe(true);
    expect(wrapAvailable('2027', '2026-12-07')).toBe(false);
  });

  it('compte les jours de l’année', () => {
    expect(daysInYear('2026')).toBe(365);
    expect(daysInYear('2028')).toBe(366);
  });
});

describe('computeWrap', () => {
  it('gère une année vide', () => {
    const w = computeWrap({ year: '2026', goals: [], days: [], reviews: [] });
    expect(w).toMatchObject({
      daysNoted: 0,
      longestStreak: 0,
      averageMood: null,
      topMood: null,
      bestMonth: null,
      topGoal: null,
      busiestMonth: null,
      bestWeekday: null,
      highlight: null,
    });
    expect(w.goals.day).toEqual({ total: 0, done: 0, percent: 0 });
  });

  it('résume humeurs, séries, objectifs et bilans', () => {
    // Mars : 10 soirées à 3 ; avril : 6 soirées à 5 (avec un trou au 4e jour).
    const days: DayEntry[] = [
      ...Array.from({ length: 10 }, (_, i) => day(shiftPeriodKey('2026-03-01', i), 3)),
      ...[0, 1, 2, 4, 5, 6].map((i) => day(shiftPeriodKey('2026-04-01', i), 5)),
    ];
    const y1 = goal({ horizon: 'year', periodKey: '2026', title: 'Courir un 10 km' });
    const y2 = goal({ horizon: 'year', periodKey: '2026', title: 'Lire 12 livres', done: true });
    const m1 = goal({ horizon: 'month', periodKey: '2026-03', parentId: y1.id, done: true });
    const goals = [
      y1,
      y2,
      m1,
      goal({ horizon: 'day', periodKey: '2026-03-02', parentId: m1.id, done: true }),
      goal({ horizon: 'day', periodKey: '2026-03-03', parentId: m1.id, done: true }),
      goal({ horizon: 'day', periodKey: '2026-04-02', done: true }),
      goal({ horizon: 'day', periodKey: '2026-04-03' }),
    ];
    const data: YearData = {
      year: '2026',
      days,
      goals,
      reviews: [review('2026-03', ['Régulier']), review('2026-04', ['Super mois'])],
    };
    const w = computeWrap(data);
    expect(w.daysNoted).toBe(16);
    expect(w.longestStreak).toBe(10);
    expect(w.topMood).toBe(3);
    expect(w.bestMonth).toBe('2026-04');
    expect(w.averageMood).toBe(3.8);
    expect(w.goals.year).toEqual({ total: 2, done: 1, percent: 50 });
    expect(w.goals.day).toEqual({ total: 4, done: 3, percent: 75 });
    expect(w.topGoal).toEqual({ title: 'Courir un 10 km', done: false, steps: 3 });
    expect(w.busiestMonth).toBe('2026-03');
    expect(w.busiestMonthDone).toBe(2);
    expect(w.reviewsWritten).toBe(2);
    expect(w.highlight).toBe('Super mois');
  });
});
