import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { GuideOverlayComponent } from '../guide/guide-overlay.component';
import { GuideService } from '../guide/guide.service';
import { FR } from '../i18n/fr';
import { OfflineBannerComponent } from '../ui/offline-banner.component';
import { TAB_ICONS } from './tab-icons';

@Component({
  selector: 'telos-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonTabs,
    IonTabBar,
    IonTabButton,
    IonLabel,
    GuideOverlayComponent,
    OfflineBannerComponent,
  ],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="aujourdhui">
          <svg class="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
            @for (d of icons.today; track d) {
              <path [attr.d]="d" />
            }
          </svg>
          <ion-label>{{ t.today }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="mois">
          <svg class="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
            @for (d of icons.month; track d) {
              <path [attr.d]="d" />
            }
          </svg>
          <ion-label>{{ t.month }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="annee">
          <svg class="tab-icon dots" viewBox="0 0 24 24" aria-hidden="true">
            @for (d of icons.year; track d) {
              <path [attr.d]="d" />
            }
          </svg>
          <ion-label>{{ t.year }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="profil">
          <svg class="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
            @for (d of icons.profile; track d) {
              <path [attr.d]="d" />
            }
          </svg>
          <ion-label>{{ t.profile }}</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
    <telos-offline-banner />
    <telos-guide-overlay />
  `,
  styles: `
    ion-tab-bar {
      border-top: 1px solid var(--telos-border);
      min-height: 56px;
    }
    .tab-icon {
      width: 26px;
      height: 26px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
      margin-bottom: 2px;
    }
    /* Mêmes proportions qu'avec les icônes Ionic : sans ion-icon, le libellé grossit. */
    ion-label {
      font-size: 12px;
      margin: 2px 0 0;
    }
    /* La grille de l'année est faite de points : trait plus épais. */
    .tab-icon.dots {
      stroke-width: 3.6;
    }
  `,
})
export class TabsPage {
  protected readonly t = FR.tabs;
  protected readonly icons = TAB_ICONS;
  private readonly guide = inject(GuideService);

  /** Première connexion : la visite démarre une fois l'onglet Aujourd'hui affiché. */
  ionViewDidEnter(): void {
    setTimeout(() => void this.guide.startIfNew(), 600);
  }
}
