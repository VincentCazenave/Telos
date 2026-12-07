import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import type { User as PublicUser } from '@telos/shared';
import { type AuthenticatedUser, CurrentUser } from '../common/current-user.decorator.js';
import { ProfileDto } from './dto/profile.dto.js';
import { toPublicUser } from './user.mapper.js';
import { UsersService } from './users.service.js';

@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async me(@CurrentUser() current: AuthenticatedUser): Promise<PublicUser> {
    return toPublicUser(await this.users.findById(current.id));
  }

  @Patch()
  async update(
    @CurrentUser() current: AuthenticatedUser,
    @Body() body: ProfileDto,
  ): Promise<PublicUser> {
    return toPublicUser(await this.users.updateProfile(current.id, body));
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@CurrentUser() current: AuthenticatedUser): Promise<void> {
    await this.users.deleteAccount(current.id);
  }
}
