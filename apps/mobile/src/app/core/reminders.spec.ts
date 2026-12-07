import type { User } from '@telos/shared';
import { buildReminders, REMINDER_IDS } from './reminders';

const user: User = {
  id: 'u1',
  email: 'a@b.fr',
  companion: 'tico',
  theme: 'system',
  reminders: { dayAt: '18:00', eveningAt: '21:30', monthEnabled: false },
  timezone: 'Europe/Paris',
  createdAt: 'x',
  updatedAt: 'x',
};

describe('buildReminders', () => {
  const now = new Date(2026, 11, 7, 10, 0); // 7 décembre 2026, 10 h, heure du téléphone

  it('programme les rappels du jour et du soir, écrits par le compagnon', () => {
    const list = buildReminders(user, now);
    expect(list.map((n) => n.id)).toEqual([REMINDER_IDS.day, REMINDER_IDS.evening]);
    expect(list[0]).toMatchObject({ title: 'Tico', schedule: { on: { hour: 18, minute: 0 } } });
    expect(list[1]).toMatchObject({
      schedule: { on: { hour: 21, minute: 30 } },
      extra: { evening: true },
    });
  });

  it('ne programme rien pour un rappel désactivé', () => {
    expect(
      buildReminders(
        { ...user, reminders: { dayAt: null, eveningAt: null, monthEnabled: false } },
        now,
      ),
    ).toEqual([]);
  });

  it('programme le bilan le dernier jour des 12 prochains mois, à 20 h', () => {
    const list = buildReminders(
      { ...user, reminders: { dayAt: null, eveningAt: null, monthEnabled: true } },
      now,
    );
    expect(list).toHaveLength(12);
    const first = list[0]?.schedule?.at as Date;
    expect([first.getFullYear(), first.getMonth(), first.getDate(), first.getHours()]).toEqual([
      2026, 11, 31, 20,
    ]);
    const feb = list[2]?.schedule?.at as Date;
    expect([feb.getMonth(), feb.getDate()]).toEqual([1, 28]); // février 2027
    expect(list[0]?.extra).toEqual({ route: '/tabs/mois/bilan/2026-12' });
  });

  it('saute le bilan du mois en cours s’il est déjà passé', () => {
    const late = new Date(2026, 11, 31, 21, 0);
    const list = buildReminders(
      { ...user, reminders: { dayAt: null, eveningAt: null, monthEnabled: true } },
      late,
    );
    expect(list).toHaveLength(11);
    expect(list[0]?.extra).toEqual({ route: '/tabs/mois/bilan/2027-01' });
  });

  it('utilise les répliques du compagnon choisi', () => {
    const [day] = buildReminders({ ...user, companion: 'nuee' }, now);
    expect(day?.title).toBe('Nuée');
  });
});
