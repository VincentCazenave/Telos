import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonLabel, IonSegment, IonSegmentButton } from '@ionic/angular';
import { isThemePreference, THEME_PREFERENCES } from '@telos/shared';
import { AuthService } from '../../core/auth.service';
import { ThemeService } from '../../core/theme.service';
import { FR } from '../../i18n/fr';

@Component({
  selector: 'telos-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, IonSegment, IonSegmentButton, IonLabel, IonButton],
  template: `
    <ion-content class="telos-page">
      <h1 class="telos-screen-title">{{ t.title }}</h1>
      <p class="telos-caption">{{ auth.user()?.email }}</p>

      <section class="telos-card block">
        <h2 id="theme-label" class="card-title">{{ t.theme }}</h2>
        <ion-segment
          aria-labelledby="theme-label"
          [value]="theme.preference()"
          (ionChange)="setTheme($event.detail.value)"
        >
          @for (pref of themes; track pref) {
            <ion-segment-button [value]="pref">
              <ion-label>{{ t.themes[pref] }}</ion-label>
            </ion-segment-button>
          }
        </ion-segment>
      </section>

      <ion-button class="block" expand="block" fill="outline" (click)="logout()">
        {{ logoutLabel }}
      </ion-button>
    </ion-content>
  `,
  styles: `
    .block {
      margin-top: var(--telos-gap);
    }
    .card-title {
      font-size: 15px;
      margin: 0 0 12px;
    }
  `,
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  protected readonly t = FR.profile;
  protected readonly logoutLabel = FR.auth.logout;
  protected readonly themes = THEME_PREFERENCES;

  protected setTheme(value: unknown): void {
    if (isThemePreference(value)) void this.theme.set(value);
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/connexion', { replaceUrl: true });
  }
}
