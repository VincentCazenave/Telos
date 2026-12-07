import { PUSH_PLATFORMS, type PushPlatform } from '@telos/shared';
import { IsIn, IsString, Matches, MaxLength } from 'class-validator';

export class RegisterDeviceDto {
  @IsString()
  @MaxLength(512)
  @Matches(/^[\w:.-]+$/, { message: 'Jeton d’appareil invalide' })
  token: string;

  @IsIn(PUSH_PLATFORMS)
  platform: PushPlatform;
}

export class TickDto {
  @IsString()
  @MaxLength(256)
  secret: string;
}
