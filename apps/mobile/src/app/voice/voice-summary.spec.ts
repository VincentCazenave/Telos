import { clock, voiceSummary } from './voice-summary';

const base = { transcript: 't', mood: null, note: null, doneGoalIds: [], tomorrowGoals: [] };

describe('voiceSummary', () => {
  it('résume ce qui a été rempli', () => {
    expect(voiceSummary({ ...base, mood: 4 })).toBe(
      'J’ai rempli : l’humeur. Vérifie, puis enregistre.',
    );
    expect(
      voiceSummary({ ...base, mood: 4, note: 'x', doneGoalIds: ['a', 'b'], tomorrowGoals: ['c'] }),
    ).toBe(
      'J’ai rempli : l’humeur, la note, 2 objectifs cochés et 1 objectif pour demain. Vérifie, puis enregistre.',
    );
  });

  it('renvoie null si rien n’a été compris', () => {
    expect(voiceSummary(base)).toBeNull();
  });

  it('affiche la durée', () => {
    expect(clock(5)).toBe('0:05');
    expect(clock(75)).toBe('1:15');
  });
});
