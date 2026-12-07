import type { Schema } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { RefreshTokenSchema } from '../auth/refresh-token.schema.js';
import { DayEntrySchema } from '../days/day-entry.schema.js';
import { GoalSchema } from '../goals/goal.schema.js';
import { MonthReviewSchema } from '../reviews/month-review.schema.js';

/**
 * Les références doivent être de vrais ObjectId : sinon Mongoose ne convertit pas
 * l'id reçu en chaîne et les filtres par utilisateur ne trouvent rien.
 */
describe('schémas : champs ObjectId', () => {
  it.each([
    ['Goal.userId', GoalSchema, 'userId'],
    ['Goal.parentId', GoalSchema, 'parentId'],
    ['DayEntry.userId', DayEntrySchema, 'userId'],
    ['MonthReview.userId', MonthReviewSchema, 'userId'],
    ['RefreshToken.userId', RefreshTokenSchema, 'userId'],
  ] as [string, Schema, string][])('%s', (_name, schema, path) => {
    expect(schema.path(path)?.instance).toBe('ObjectId');
  });
});
