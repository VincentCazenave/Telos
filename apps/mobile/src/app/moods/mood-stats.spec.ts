import { averageMood, calendarCells, moodDistribution } from './mood-stats';

describe('statistiques d’humeur', () => {
  it('compte les jours par humeur', () => {
    expect(moodDistribution([{ mood: 4 }, { mood: 4 }, { mood: 1 }])).toEqual({
      1: 1,
      2: 0,
      3: 0,
      4: 2,
      5: 0,
    });
  });

  it('calcule l’humeur moyenne arrondie', () => {
    expect(averageMood([])).toBeNull();
    expect(averageMood([{ mood: 5 }, { mood: 4 }])).toBe(5);
    expect(averageMood([{ mood: 1 }, { mood: 2 }, { mood: 2 }])).toBe(2);
  });

  it('place le 1er du mois sous le bon jour de la semaine (lundi en premier)', () => {
    // 1er décembre 2026 = mardi → une case vide avant.
    const dec = calendarCells('2026-12');
    expect(dec[0]).toBeNull();
    expect(dec[1]).toBe('2026-12-01');
    expect(dec.filter(Boolean)).toHaveLength(31);
    // 1er février 2027 = lundi → aucune case vide.
    expect(calendarCells('2027-02')[0]).toBe('2027-02-01');
  });
});
