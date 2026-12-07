import { cleanLines, prefillReview } from './review-prefill';

const goals = [
  { title: 'Courir 40 km', done: true },
  { title: 'Lire 2 livres', done: false },
];

describe('bilan prérempli', () => {
  it('en fin de mois, range les objectifs faits dans le + et les autres dans le −', () => {
    expect(prefillReview({ goals, entries: [], monthEnding: true })).toEqual({
      plus: ['Courir 40 km'],
      minus: ['Lire 2 livres (pas terminé)'],
    });
  });

  it('en cours de mois, ne met pas les objectifs en cours dans le −', () => {
    expect(prefillReview({ goals, entries: [], monthEnding: false })).toEqual({
      plus: ['Courir 40 km'],
      minus: [],
    });
  });

  it('compte les belles journées et les journées difficiles', () => {
    const entries = [{ mood: 5 }, { mood: 4 }, { mood: 3 }, { mood: 1 }] as const;
    expect(prefillReview({ goals: [], entries, monthEnding: false })).toEqual({
      plus: ['2 journées « Bien » ou « Super »'],
      minus: ['1 journée « Très dur » ou « Bof »'],
    });
  });

  it('nettoie les lignes avant l’envoi', () => {
    expect(cleanLines(['  ok ', '', '   ', 'x'.repeat(300)])).toEqual(['ok', 'x'.repeat(280)]);
    expect(cleanLines(Array.from({ length: 25 }, (_, i) => `l${i}`))).toHaveLength(20);
  });
});
