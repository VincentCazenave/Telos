import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  AlertController,
  IonButton,
  IonContent,
  IonInput,
  IonLabel,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonToggle,
  ToastController,
} from '@ionic/angular';
import {
  COMPANIONS,
  type CompanionId,
  DEFAULT_REMINDERS,
  isThemePreference,
  type ReminderSettings,
  THEME_PREFERENCES,
} from '@telos/shared';
import { CompanionComponent } from '../../companions/companion.component';
import { COMPANION_INFO } from '../../companions/companions';
import { errorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { NotificationPermission } from '../../core/notification-permission';
import { type ProfileChanges, UsersApi } from '../../core/users.api';
import { Push } from '../../core/push';
import { ThemeService } from '../../core/theme.service';
import { GuideService } from '../../guide/guide.service';
import { DataExport } from '../../core/data-export';
import { FR } from '../../i18n/fr';

type ReminderKey = 'dayAt' | 'eveningAt';

@Component({
  selector: 'telos-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonButton,
    IonInput,
    IonToggle,
    IonNote,
    CompanionComponent,
  ],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly users = inject(UsersApi);
  private readonly permission = inject(NotificationPermission);
  private readonly alerts = inject(AlertController);
  private readonly dataExport = inject(DataExport);
  protected readonly legal = FR.legal;
  protected readonly exporting = signal(false);
  private readonly guide = inject(GuideService);
  protected readonly guideLabel = FR.guide.replay;
  private readonly toasts = inject(ToastController);
  private readonly router = inject(Router);
  private readonly push = inject(Push);

  protected readonly t = FR.profile;
  protected readonly logoutLabel = FR.auth.logout;
  protected readonly themes = THEME_PREFERENCES;
  protected readonly companions = COMPANIONS;
  protected readonly info = COMPANION_INFO;

  protected readonly user = this.auth.user;
  protected readonly companion = computed(() => COMPANION_INFO[this.user()?.companion ?? 'grain']);
  protected readonly reminders = computed(() => this.user()?.reminders ?? DEFAULT_REMINDERS);
  protected readonly picking = signal(false);
  protected readonly name = signal(this.user()?.name ?? '');
  protected readonly notificationsBlocked = signal(false);
  protected readonly error = signal<string | null>(null);

  ionViewWillEnter(): void {
    this.name.set(this.user()?.name ?? '');
    void this.checkPermission();
  }

  protected async pickCompanion(id: CompanionId): Promise<void> {
    this.picking.set(false);
    await this.save({ companion: id });
  }

  protected async saveName(): Promise<void> {
    const name = this.name().trim();
    if (name !== (this.user()?.name ?? '')) await this.save({ name }, true);
  }

  protected async setTheme(value: unknown): Promise<void> {
    if (!isThemePreference(value)) return;
    await this.theme.set(value);
    await this.save({ theme: value });
  }

  protected async toggleReminder(key: ReminderKey, on: boolean): Promise<void> {
    await this.saveReminders({ [key]: on ? DEFAULT_REMINDERS[key] : null });
  }

  protected async setTime(key: ReminderKey, value: string | null | undefined): Promise<void> {
    if (value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value))
      await this.saveReminders({ [key]: value });
  }

  protected async toggleMonth(on: boolean): Promise<void> {
    await this.saveReminders({ monthEnabled: on });
  }

  protected async allowNotifications(): Promise<void> {
    const granted = await this.permission.request();
    this.notificationsBlocked.set(!granted);
    if (granted) await this.push.start();
    const user = this.user();
    if (user) this.auth.setUser({ ...user }); // relance la programmation des rappels
  }

  protected async logout(): Promise<void> {
    await this.push.stop();
    await this.auth.logout();
    await this.router.navigateByUrl('/connexion', { replaceUrl: true });
  }

  protected async deleteAccount(): Promise<void> {
    const alert = await this.alerts.create({
      header: this.t.deleteTitle,
      message: this.t.deleteMessage,
      buttons: [
        { text: this.t.cancel, role: 'cancel' },
        { text: this.t.deleteConfirm, role: 'destructive' },
      ],
    });
    await alert.present();
    if ((await alert.onDidDismiss()).role !== 'destructive') return;
    try {
      await this.push.stop();
      await this.users.remove();
      await this.auth.clear();
      await this.router.navigateByUrl('/bienvenue', { replaceUrl: true });
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  private async saveReminders(changes: Partial<ReminderSettings>): Promise<void> {
    await this.save({ reminders: { ...this.reminders(), ...changes } });
  }

  private async save(changes: ProfileChanges, toast = false): Promise<void> {
    this.error.set(null);
    try {
      this.auth.setUser(await this.users.update(changes));
      if (toast) {
        const t = await this.toasts.create({
          message: this.t.saved,
          duration: 1500,
          position: 'top',
        });
        await t.present();
      }
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  private async checkPermission(): Promise<void> {
    try {
      const { display } = await LocalNotifications.checkPermissions();
      this.notificationsBlocked.set(display === 'denied');
    } catch {
      this.notificationsBlocked.set(false);
    }
  }

  protected replayGuide(): Promise<void> {
    return this.guide.start();
  }

  protected async exportData(): Promise<void> {
    this.exporting.set(true);
    this.error.set(null);
    try {
      await this.dataExport.run();
    } catch (error) {
      // Feuille de partage fermée sans choisir : rien à signaler.
      if (!String((error as Error)?.message ?? '').includes('cancel')) {
        this.error.set(errorMessage(error));
      }
    } finally {
      this.exporting.set(false);
    }
  }
}
