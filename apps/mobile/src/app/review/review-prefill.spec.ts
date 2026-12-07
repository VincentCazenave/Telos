import { cleanLines, prefillReview } from './review-prefill';

describe('bilan prérempli', () => {
  it('range les objectifs faits dans le + et les autres dans le −', () => {
    expect(
      prefillReview([
        { title: 'Courir 40 km', done: true },
        { title: 'Lire 2 livres', done: false },
      ]),
    ).toEqual({ plus: ['Courir 40 km'], minus: ['Lire 2 livres (pas terminé)'] });
  });

  it('nettoie les lignes avant l’envoi', () => {
    expect(cleanLines(['  ok ', '', '   ', 'x'.repeat(300)])).toEqual(['ok', 'x'.repeat(280)]);
    expect(cleanLines(Array.from({ length: 25 }, (_, i) => `l${i}`))).toHaveLength(20);
  });
});
