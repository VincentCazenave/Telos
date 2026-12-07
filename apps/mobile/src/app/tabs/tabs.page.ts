import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { calendarOutline, gridOutline, personCircleOutline, sunnyOutline } from 'ionicons/icons';
import { GuideOverlayComponent } from '../guide/guide-overlay.component';
import { GuideService } from '../guide/guide.service';
import { FR } from '../i18n/fr';

@Component({
  selector: 'telos-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, GuideOverlayComponent],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="aujourdhui">
          <ion-icon name="sunny-outline" aria-hidden="true" />
          <ion-label>{{ t.today }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="mois">
          <ion-icon name="calendar-outline" aria-hidden="true" />
          <ion-label>{{ t.month }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="annee">
          <ion-icon name="grid-outline" aria-hidden="true" />
          <ion-label>{{ t.year }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="profil">
          <ion-icon name="person-circle-outline" aria-hidden="true" />
          <ion-label>{{ t.profile }}</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
    <telos-guide-overlay />
  `,
  styles: `
    ion-tab-bar {
      border-top: 1px solid var(--telos-border);
      min-height: 56px;
    }
  `,
})
export class TabsPage {
  protected readonly t = FR.tabs;
  private readonly guide = inject(GuideService);

  constructor() {
    addIcons({ sunnyOutline, calendarOutline, gridOutline, personCircleOutline });
  }

  /** Première connexion : la visite démarre une fois l'onglet Aujourd'hui affiché. */
  ionViewDidEnter(): void {
    setTimeout(() => void this.guide.startIfNew(), 600);
  }
}
