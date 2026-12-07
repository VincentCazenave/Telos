import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Put } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model, Types } from 'mongoose';
import { type AuthenticatedUser, CurrentUser } from '../common/current-user.decorator.js';
import { Device } from './device.schema.js';
import { RegisterDeviceDto } from './device.dto.js';

/** Inscription des téléphones aux notifications push. */
@Controller('devices')
export class DevicesController {
  constructor(@InjectModel(Device.name) private readonly devices: Model<Device>) {}

  /** Idempotent : un jeton déjà connu passe au compte connecté. */
  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  async register(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: RegisterDeviceDto,
  ): Promise<void> {
    await this.devices
      .updateOne(
        { token: body.token },
        { $set: { userId: new Types.ObjectId(user.id), platform: body.platform } },
        { upsert: true },
      )
      .exec();
  }

  /** À la déconnexion. Sans effet si le jeton n'est pas à ce compte. */
  @Delete(':token')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('token') token: string,
  ): Promise<void> {
    await this.devices.deleteOne({ token, userId: new Types.ObjectId(user.id) }).exec();
  }
}
