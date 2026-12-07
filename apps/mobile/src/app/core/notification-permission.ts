import { Injectable } from '@angular/core';
import { LocalNotifications } from '@capacitor/local-notifications';

/** Autorisation des notifications locales (rappels écrits par le compagnon). */
@Injectable({ providedIn: 'root' })
export class NotificationPermission {
  async request(): Promise<boolean> {
    try {
      const { display } = await LocalNotifications.requestPermissions();
      return display === 'granted';
    } catch {
      return false; // navigateur sans notifications
    }
  }
}
