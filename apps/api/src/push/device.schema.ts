import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { PUSH_PLATFORMS, type PushPlatform } from '@telos/shared';
import { type HydratedDocument, SchemaTypes, Types } from 'mongoose';

/** Un téléphone inscrit aux notifications push. */
@Schema({ timestamps: true, collection: 'devices' })
export class Device {
  @Prop({ type: SchemaTypes.ObjectId, required: true, index: true })
  userId: Types.ObjectId;

  /** Jeton FCM (Android) ou APNs (iOS). Un jeton n'appartient qu'à un compte à la fois. */
  @Prop({ required: true, unique: true })
  token: string;

  @Prop({ type: String, enum: PUSH_PLATFORMS, required: true })
  platform: PushPlatform;

  createdAt: Date;
  updatedAt: Date;
}

export type DeviceDocument = HydratedDocument<Device>;
export const DeviceSchema = SchemaFactory.createForClass(Device);
