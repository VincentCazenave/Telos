import type { MonthReview as PublicMonthReview } from '@telos/shared';
import type { MonthReviewDocument } from './month-review.schema.js';

export function toPublicMonthReview(doc: MonthReviewDocument): PublicMonthReview {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    month: doc.month,
    plus: [...doc.plus],
    minus: [...doc.minus],
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
