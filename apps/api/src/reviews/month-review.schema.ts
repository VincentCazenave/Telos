import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'month_reviews' })
export class MonthReview {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  userId: Types.ObjectId;

  /** 'YYYY-MM'. */
  @Prop({ required: true })
  month: string;

  @Prop({ type: [String], default: [] })
  plus: string[];

  @Prop({ type: [String], default: [] })
  minus: string[];

  createdAt: Date;
  updatedAt: Date;
}

export type MonthReviewDocument = HydratedDocument<MonthReview>;
export const MonthReviewSchema = SchemaFactory.createForClass(MonthReview);
MonthReviewSchema.index({ userId: 1, month: 1 }, { unique: true });
