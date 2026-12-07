import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { Clock } from './clock';
import { Today } from './today';

describe('Today', () => {
  const user = signal<{ timezone: string } | null>(null);

  beforeEach(() => {
    user.set(null);
    TestBed.configureTestingModule({
      providers: [
        // 23 h 30 UTC : déjà le lendemain à Paris, encore la veille à New York.
        {
          provide: Clock,
          useValue: {
            now: () => new Date('2026-12-31T23:30:00Z'),
            timeZone: () => 'America/New_York',
          },
        },
        { provide: AuthService, useValue: { user } },
      ],
    });
  });

  it('utilise le fuseau du téléphone tant que l’utilisateur n’est pas chargé', () => {
    const today = TestBed.inject(Today);
    expect(today.key()).toBe('2026-12-31');
    expect(today.tomorrow()).toBe('2027-01-01');
  });

  it('utilise le fuseau du profil quand il est connu', () => {
    user.set({ timezone: 'Europe/Paris' });
    const today = TestBed.inject(Today);
    expect(today.key()).toBe('2027-01-01');
    expect(today.key('month')).toBe('2027-01');
    expect(today.key('year')).toBe('2027');
  });
});
