import { computeWrap } from '@telos/shared';
import { wrapSlides } from './wrap-slides';

describe('wrapSlides', () => {
  it('garde seulement l’intro et la fin pour une année vide', () => {
    const slides = wrapSlides(computeWrap({ year: '2026', goals: [], days: [], reviews: [] }));
    expect(slides.map((s) => s.id)).toEqual(['intro', 'outro']);
    expect(slides[1]?.title).toBe('On remet ça en 2027 ?');
  });

  it('montre humeurs, objectifs et bilans quand il y en a', () => {
    const days = Array.from({ length: 6 }, (_, i) => ({
      id: `d${i}`,
      userId: 'u',
      date: `2026-04-0${i + 1}`,
      mood: 4 as const,
      source: 'manual' as const,
      createdAt: '',
      updatedAt: '',
    }));
    const goals = [
      {
        id: 'g1',
        userId: 'u',
        title: 'Lire',
        horizon: 'day' as const,
        periodKey: '2026-04-02',
        done: true,
        essential: false,
        order: 0,
        createdAt: '',
        updatedAt: '',
      },
    ];
    const reviews = [
      {
        id: 'r',
        userId: 'u',
        month: '2026-04',
        plus: ['Fier'],
        minus: [],
        createdAt: '',
        updatedAt: '',
      },
    ];
    const slides = wrapSlides(computeWrap({ year: '2026', goals, days, reviews }));
    expect(slides.map((s) => s.id)).toEqual([
      'intro',
      'days',
      'mood',
      'best-month',
      'goals',
      'rhythm',
      'highlight',
      'outro',
    ]);
    const mood = slides.find((s) => s.id === 'mood');
    expect(mood?.title).toBe('Le plus souvent : Bien');
    expect(mood?.bars?.[1]).toMatchObject({ label: 'Bien', value: 6, percent: 100 });
    expect(slides.find((s) => s.id === 'best-month')?.title).toBe('Avril');
    expect(slides.find((s) => s.id === 'highlight')?.quote).toBe('Fier');
  });
});
