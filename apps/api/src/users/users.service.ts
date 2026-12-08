import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import type { ProfileDto } from './dto/profile.dto.js';
import { User, type UserDocument } from './user.schema.js';

/**
 * Collections qui contiennent des données d'utilisateur (champ `userId`),
 * vidées à la suppression du compte. Chaque module de données s'y ajoute.
 */
export const USER_OWNED_COLLECTIONS = [
  'refresh_tokens',
  'goals',
  'day_entries',
  'month_reviews',
  'devices',
  'voice_usage',
];

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async findById(id: string): Promise<UserDocument> {
    const user = await this.users.findById(id).exec();
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    return user;
  }

  async updateProfile(id: string, profile: ProfileDto): Promise<UserDocument> {
    const user = await this.findById(id);
    user.set(profile);
    return user.save();
  }

  /** Supprime le compte et toutes les données qui lui appartiennent. */
  async deleteAccount(id: string): Promise<void> {
    const user = await this.findById(id);
    await Promise.all(
      USER_OWNED_COLLECTIONS.map((name) =>
        this.connection.collection(name).deleteMany({ userId: user._id }),
      ),
    );
    await user.deleteOne();
  }
}
