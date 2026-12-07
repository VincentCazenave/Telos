import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type Horizon, HORIZONS, LIMITS } from '@telos/shared';
import { type HydratedDocument, SchemaTypes, Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'goals' })
export class Goal {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: LIMITS.goalTitleMax })
  title: string;

  @Prop({ trim: true, maxlength: LIMITS.goalDescriptionMax })
  description?: string;

  @Prop({ type: String, enum: HORIZONS, required: true })
  horizon: Horizon;

  /** 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD', calculée côté client dans le fuseau de l'utilisateur. */
  @Prop({ required: true })
  periodKey: string;

  /** Objectif de l'horizon supérieur, dans la période parente. */
  @Prop({ type: SchemaTypes.ObjectId })
  parentId?: Types.ObjectId;

  @Prop({ default: false })
  done: boolean;

  @Prop()
  doneAt?: Date;

  @Prop({ default: false })
  essential: boolean;

  @Prop({ default: 0 })
  order: number;

  createdAt: Date;
  updatedAt: Date;
}

export type GoalDocument = HydratedDocument<Goal>;
export const GoalSchema = SchemaFactory.createForClass(Goal);
GoalSchema.index({ userId: 1, horizon: 1, periodKey: 1, order: 1 });
GoalSchema.index({ userId: 1, parentId: 1 });
