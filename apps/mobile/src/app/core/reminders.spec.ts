import type { User } from '@telos/shared';
import { buildReminders, essentialBody, REMINDER_IDS } from './reminders';

const user: User = {
  id: 'u1',
  email: 'a@b.fr',
  companion: 'tico',
  theme: 'system',
  reminders: { dayAt: '18:00', eveningAt: '21:30', monthEnabled: false },
  timezone: 'Europe/Paris',
  plan: 'free',
  createdAt: 'x',
  updatedAt: 'x',
};

describe('buildReminders', () => {
  const now = new Date(2026, 11, 7, 10, 0); // 7 décembre 2026, 10 h, heure du téléphone

  it('programme les objectifs du jour sur 30 jours et la soirée, écrits par le compagnon', () => {
    const list = buildReminders(user, now);
    const days = list.filter((n) => n.id >= REMINDER_IDS.dayFirst);
    expect(days).toHaveLength(30);
    const first = days[0]?.schedule?.at as Date;
    expect([first.getMonth(), first.getDate(), first.getHours()]).toEqual([11, 7, 18]);
    expect(days[0]).toMatchObject({ title: 'Tico', id: REMINDER_IDS.dayFirst });
    expect(list.find((n) => n.id === REMINDER_IDS.evening)).toMatchObject({
      schedule: { on: { hour: 21, minute: 30 } },
      extra: { evening: true },
    });
    // Au plus 64 notifications en attente sur iOS.
    const all = buildReminders(
      { ...user, reminders: { ...user.reminders, monthEnabled: true } },
      now,
    );
    expect(all.length).toBeLessThanOrEqual(64);
  });

  it('saute le rappel du jour s’il est déjà passé', () => {
    const late = new Date(2026, 11, 7, 19, 0);
    const first = buildReminders(user, late)[0]?.schedule?.at as Date;
    expect(first.getDate()).toBe(8);
  });

  it('cite l’essentiel non coché du jour', () => {
    const list = buildReminders(user, now, { '2026-12-07': ['Courir 5 km'] });
    expect(list[0]?.body).toContain('« Courir 5 km »');
    expect(list[1]?.body).not.toContain('Courir');
    expect(essentialBody('À faire : {goal}', ['A', 'B', 'C'])).toBe(
      'À faire : « A » (et 2 autres)',
    );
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
