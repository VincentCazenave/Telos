import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { DAY_ENTRY_SOURCES, type DayEntrySource, LIMITS, type Mood, MOODS } from '@telos/shared';
import { type HydratedDocument, SchemaTypes, Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'day_entries' })
export class DayEntry {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  userId: Types.ObjectId;

  /** 'YYYY-MM-DD' dans le fuseau de l'utilisateur. */
  @Prop({ required: true })
  date: string;

  @Prop({ type: Number, enum: MOODS, required: true })
  mood: Mood;

  @Prop({ trim: true, maxlength: LIMITS.dayNoteMax })
  note?: string;

  @Prop({ type: String, enum: DAY_ENTRY_SOURCES, default: 'manual' })
  source: DayEntrySource;

  createdAt: Date;
  updatedAt: Date;
}

export type DayEntryDocument = HydratedDocument<DayEntry>;
export const DayEntrySchema = SchemaFactory.createForClass(DayEntry);
DayEntrySchema.index({ userId: 1, date: 1 }, { unique: true });
