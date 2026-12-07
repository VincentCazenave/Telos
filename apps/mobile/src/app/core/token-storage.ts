import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

/** Stockage du jeton de rafraîchissement : Keychain / Keystore sur téléphone. */
export abstract class TokenStorage {
  abstract get(): Promise<string | null>;
  abstract set(token: string): Promise<void>;
  abstract clear(): Promise<void>;
}

const KEY = 'telos.refreshToken';

@Injectable()
export class CapacitorTokenStorage extends TokenStorage {
  private readonly native = Capacitor.isNativePlatform();

  async get(): Promise<string | null> {
    if (!this.native) return (await Preferences.get({ key: KEY })).value;
    try {
      return (await SecureStoragePlugin.get({ key: KEY })).value;
    } catch {
      return null; // clé absente
    }
  }

  async set(token: string): Promise<void> {
    if (!this.native) {
      await Preferences.set({ key: KEY, value: token });
      return;
    }
    await SecureStoragePlugin.set({ key: KEY, value: token });
  }

  async clear(): Promise<void> {
    if (!this.native) {
      await Preferences.remove({ key: KEY });
      return;
    }
    try {
      await SecureStoragePlugin.remove({ key: KEY });
    } catch {
      // déjà absente
    }
  }
}
