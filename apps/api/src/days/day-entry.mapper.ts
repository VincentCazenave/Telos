import type { DayEntry as PublicDayEntry } from '@telos/shared';
import type { DayEntryDocument } from './day-entry.schema.js';

export function toPublicDayEntry(doc: DayEntryDocument): PublicDayEntry {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    date: doc.date,
    mood: doc.mood,
    ...(doc.note ? { note: doc.note } : {}),
    source: doc.source,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
