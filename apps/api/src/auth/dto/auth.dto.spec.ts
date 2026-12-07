import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { RegisterDto } from './auth.dto.js';

async function errorsOf(input: Record<string, unknown>): Promise<string[]> {
  const dto = plainToInstance(RegisterDto, input);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  const props = (e: (typeof errors)[number]): string[] => [
    e.property,
    ...(e.children ?? []).flatMap((c) => props(c).map((p) => `${e.property}.${p}`)),
  ];
  return errors.flatMap(props);
}

const valid = { email: '  Vincent@Exemple.FR ', password: 'motdepasse' };

describe('RegisterDto', () => {
  it('accepte une inscription minimale et normalise l’email', async () => {
    expect(await errorsOf(valid)).toEqual([]);
    expect(plainToInstance(RegisterDto, valid).email).toBe('vincent@exemple.fr');
  });

  it('accepte le profil de l’onboarding', async () => {
    expect(
      await errorsOf({
        ...valid,
        companion: 'tico',
        theme: 'dark',
        timezone: 'Europe/Paris',
        reminders: { dayAt: '18:00', eveningAt: null, monthEnabled: false },
      }),
    ).toEqual([]);
  });

  it.each([
    [{ email: 'pas-un-email' }, 'email'],
    [{ password: 'court' }, 'password'],
    [{ companion: 'mousse' }, 'companion'],
    [{ theme: 'bleu' }, 'theme'],
    [{ timezone: 'Mars/Olympus' }, 'timezone'],
    [{ reminders: { dayAt: '25:00', eveningAt: null, monthEnabled: false } }, 'reminders'],
    [{ role: 'admin' }, 'role'],
  ])('refuse %o', async (override, field) => {
    const errors = await errorsOf({ ...valid, ...override });
    expect(errors.some((e) => e.startsWith(field))).toBe(true);
  });
});
