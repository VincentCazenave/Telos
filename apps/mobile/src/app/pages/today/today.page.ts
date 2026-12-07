import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonNote } from '@ionic/angular';
import { COMPANION_INFO } from '../../companions/companions';
import { SpeechBubbleComponent } from '../../companions/speech-bubble.component';
import { AuthService } from '../../core/auth.service';
import { FR } from '../../i18n/fr';

@Component({
  selector: 'telos-today',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent, IonNote, SpeechBubbleComponent],
  template: `
    <ion-content class="telos-page">
      <h1 class="telos-screen-title">{{ title }}</h1>
      @if (notice) {
        <ion-note role="status">{{ notice }}</ion-note>
      }
      @if (companion(); as c) {
        <telos-speech-bubble
          class="block"
          [companion]="c.id"
          [text]="c.texts.firstDay"
          [mood]="4"
        />
      }
      <p class="telos-caption">{{ placeholder }}</p>
    </ion-content>
  `,
  styles: `
    .block {
      margin: var(--telos-gap) 0;
    }
  `,
})
export class TodayPage {
  private readonly auth = inject(AuthService);
  protected readonly title = FR.tabs.today;
  protected readonly placeholder = FR.placeholders.today;
  protected readonly notice =
    (inject(Router).getCurrentNavigation()?.extras.state?.['notice'] as string | undefined) ?? null;
  protected readonly companion = computed(() => {
    const user = this.auth.user();
    return user ? COMPANION_INFO[user.companion] : null;
  });
}
