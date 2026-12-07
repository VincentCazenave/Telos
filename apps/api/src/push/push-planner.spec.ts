import { DEFAULT_REMINDERS } from '@telos/shared';
import { describe, expect, it } from 'vitest';
import { localMinutes, type PlannerUser, pushCandidates } from './push-planner.js';

const user = (o: Partial<PlannerUser> = {}): PlannerUser => ({
  timezone: 'Europe/Paris',
  companion: 'grain',
  reminders: { ...DEFAULT_REMINDERS, monthEnabled: true },
  ...o,
});

// En décembre, Paris = UTC+1.
const at = (iso: string): Date => new Date(iso);

describe('localMinutes', () => {
  it('donne l’heure dans le fuseau de l’utilisateur', () => {
    expect(localMinutes(at('2026-12-07T20:15:00Z'), 'Europe/Paris')).toBe(21 * 60 + 15);
    expect(localMinutes(at('2026-12-07T20:15:00Z'), 'America/New_York')).toBe(15 * 60 + 15);
  });
});

describe('pushCandidates', () => {
  it('ouvre le rappel du soir à son heure, pendant une heure', () => {
    expect(pushCandidates(user(), at('2026-12-07T19:59:00Z'))).toEqual([]);
    expect(pushCandidates(user(), at('2026-12-07T20:00:00Z'))).toEqual([
      { kind: 'evening', periodKey: '2026-12-07' },
    ]);
    expect(pushCandidates(user(), at('2026-12-07T20:59:00Z'))).toHaveLength(1);
    expect(pushCandidates(user(), at('2026-12-07T21:00:00Z'))).toEqual([]);
  });

  it('ne repart pas une fois traité, ni si le rappel est coupé', () => {
    const now = at('2026-12-07T17:10:00Z');
    expect(pushCandidates(user(), now)).toEqual([{ kind: 'day', periodKey: '2026-12-07' }]);
    expect(pushCandidates(user({ lastPush: { day: '2026-12-07' } }), now)).toEqual([]);
    const off = { ...DEFAULT_REMINDERS, dayAt: null };
    expect(pushCandidates(user({ reminders: off }), now)).toEqual([]);
  });

  it('bilan le dernier jour du mois à 20 h, s’il est activé', () => {
    const now = at('2026-11-30T19:05:00Z');
    expect(pushCandidates(user(), now)).toContainEqual({ kind: 'month', periodKey: '2026-11' });
    const off = { ...DEFAULT_REMINDERS, monthEnabled: false };
    expect(pushCandidates(user({ reminders: off }), now)).not.toContainEqual(
      expect.objectContaining({ kind: 'month' }),
    );
    expect(pushCandidates(user(), at('2026-11-29T19:05:00Z'))).toEqual([]);
  });

  it('wrap le 1er décembre à 11 h, corrélations à midi une seule fois', () => {
    expect(pushCandidates(user(), at('2026-12-01T10:30:00Z'))).toEqual([
      { kind: 'wrap', periodKey: '2026' },
    ]);
    expect(pushCandidates(user(), at('2026-12-02T11:30:00Z'))).toEqual([
      { kind: 'correlations', periodKey: '2026-12-02' },
    ]);
    expect(
      pushCandidates(
        user({ lastPush: { correlations: '2026-10-01' } }),
        at('2026-12-02T11:30:00Z'),
      ),
    ).toEqual([]);
  });
});
