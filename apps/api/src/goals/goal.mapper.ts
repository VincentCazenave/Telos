import type { Goal as PublicGoal } from '@telos/shared';
import type { GoalDocument } from './goal.schema.js';

export function toPublicGoal(doc: GoalDocument): PublicGoal {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    title: doc.title,
    ...(doc.description ? { description: doc.description } : {}),
    horizon: doc.horizon,
    periodKey: doc.periodKey,
    ...(doc.parentId ? { parentId: doc.parentId.toString() } : {}),
    done: doc.done,
    essential: doc.essential ?? false,
    ...(doc.doneAt ? { doneAt: doc.doneAt.toISOString() } : {}),
    order: doc.order,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
