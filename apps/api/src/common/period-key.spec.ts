import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateGoalDto, ListGoalsQuery, UpdateGoalDto } from '../goals/dto/goal.dto.js';
import { DaysRangeQuery, PutDayDto } from '../days/dto/day.dto.js';
import { PutReviewDto } from '../reviews/dto/review.dto.js';
import { PeriodKeyPipe } from './period-key.js';

async function invalidFields<T extends object>(cls: new () => T, input: object): Promise<string[]> {
  const errors = await validate(plainToInstance(cls, input), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.map((e) => e.property);
}

describe('PeriodKeyPipe', () => {
  it('laisse passer une clé valide', () => {
    expect(new PeriodKeyPipe('day').transform('2027-02-28')).toBe('2027-02-28');
    expect(new PeriodKeyPipe('month').transform('2027-02')).toBe('2027-02');
  });

  it.each([
    ['day', '2027-02-30'],
    ['day', '2027-02'],
    ['month', '2027-13'],
    ['month', '2027-01-01'],
  ] as const)('refuse %s « %s »', (horizon, key) => {
    expect(() => new PeriodKeyPipe(horizon).transform(key)).toThrow(BadRequestException);
  });
});

describe('CreateGoalDto', () => {
  const base = { title: '  Courir 10 km  ', horizon: 'day', periodKey: '2027-01-15' };

  it('accepte un objectif du jour et retire les espaces du titre', async () => {
    expect(await invalidFields(CreateGoalDto, base)).toEqual([]);
    expect(plainToInstance(CreateGoalDto, base).title).toBe('Courir 10 km');
  });

  it('vérifie que la période correspond à l’horizon', async () => {
    expect(await invalidFields(CreateGoalDto, { ...base, horizon: 'month' })).toEqual([
      'periodKey',
    ]);
    expect(
      await invalidFields(CreateGoalDto, { ...base, horizon: 'year', periodKey: '2027' }),
    ).toEqual([]);
  });

  it.each([
    [{ title: '   ' }, 'title'],
    [{ title: 'x'.repeat(121) }, 'title'],
    [{ description: 'x'.repeat(501) }, 'description'],
    [{ horizon: 'week' }, 'horizon'],
    [{ parentId: '123' }, 'parentId'],
    [{ userId: '65a1b2c3d4e5f60718293a4b' }, 'userId'],
  ])('refuse %o', async (override, field) => {
    expect(await invalidFields(CreateGoalDto, { ...base, ...override })).toContain(field);
  });
});

describe('UpdateGoalDto', () => {
  it('accepte parentId null pour détacher', async () => {
    expect(await invalidFields(UpdateGoalDto, { parentId: null, done: true })).toEqual([]);
  });

  it('refuse un ordre négatif', async () => {
    expect(await invalidFields(UpdateGoalDto, { order: -1 })).toEqual(['order']);
  });
});

describe('ListGoalsQuery', () => {
  it('accepte horizon + periodKey, ou parentId seul', async () => {
    expect(await invalidFields(ListGoalsQuery, { horizon: 'month', periodKey: '2027-01' })).toEqual(
      [],
    );
    expect(await invalidFields(ListGoalsQuery, { parentId: '65a1b2c3d4e5f60718293a4b' })).toEqual(
      [],
    );
  });

  it('refuse une période sans horizon', async () => {
    expect(await invalidFields(ListGoalsQuery, { periodKey: '2027-01' })).toEqual(['periodKey']);
  });
});

describe('PutDayDto et DaysRangeQuery', () => {
  it('accepte une humeur de 1 à 5 et une note courte', async () => {
    expect(await invalidFields(PutDayDto, { mood: 4, note: 'Belle soirée' })).toEqual([]);
  });

  it.each([0, 6, 2.5, 'bien'])('refuse l’humeur %s', async (mood) => {
    expect(await invalidFields(PutDayDto, { mood })).toEqual(['mood']);
  });

  it('refuse une note trop longue', async () => {
    expect(await invalidFields(PutDayDto, { mood: 3, note: 'x'.repeat(281) })).toEqual(['note']);
  });

  it('valide les bornes de la plage', async () => {
    expect(await invalidFields(DaysRangeQuery, { from: '2027-01-01', to: '2027-12-31' })).toEqual(
      [],
    );
    expect(await invalidFields(DaysRangeQuery, { from: '2027-1-1', to: '2027-12-31' })).toEqual([
      'from',
    ]);
  });
});

describe('PutReviewDto', () => {
  it('accepte des listes et retire les espaces', async () => {
    const input = { plus: [' Courses tenues '], minus: [] };
    expect(await invalidFields(PutReviewDto, input)).toEqual([]);
    expect(plainToInstance(PutReviewDto, input).plus).toEqual(['Courses tenues']);
  });

  it('refuse les lignes vides et les listes trop longues', async () => {
    expect(await invalidFields(PutReviewDto, { plus: ['  '], minus: [] })).toEqual(['plus']);
    expect(
      await invalidFields(PutReviewDto, { plus: [], minus: Array.from({ length: 21 }, () => 'x') }),
    ).toEqual(['minus']);
  });
});
