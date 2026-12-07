import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Location } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { isLegalDocId, LEGAL_DOCS } from '@telos/shared';
import { FR } from '../i18n/fr';

/** CGU ou politique de confidentialité, lisibles sans compte. */
@Component({
  selector: 'telos-legal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonContent],
  template: `
    <ion-content>
      <main class="wrap">
        <button type="button" class="back" (click)="back()">← {{ t.back }}</button>
        @if (page(); as d) {
          <h1 class="telos-screen-title">{{ d.title }}</h1>
          <p class="telos-caption">{{ t.updated(d.updated) }}</p>
          <p>{{ d.intro }}</p>
          @for (s of d.sections; track s.title) {
            <h2>{{ s.title }}</h2>
            @for (p of s.paragraphs; track $index) {
              <p>{{ p }}</p>
            }
          }
        }
      </main>
    </ion-content>
  `,
  styles: `
    .wrap {
      max-width: 560px;
      margin: 0 auto;
      padding: calc(env(safe-area-inset-top) + 8px) 0 32px;
      line-height: 1.55;
    }
    .back {
      min-height: 44px;
      background: none;
      border: 0;
      padding: 0;
      font: inherit;
      font-weight: 600;
      color: var(--telos-primary);
      cursor: pointer;
    }
    h2 {
      font-size: 17px;
      margin: 24px 0 6px;
    }
    p {
      margin: 0 0 10px;
    }
  `,
})
export class LegalPage {
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  private readonly location = inject(Location);
  private readonly router = inject(Router);

  protected readonly t = FR.legal;
  protected readonly page = computed(() => {
    const id = this.params()?.get('doc');
    return isLegalDocId(id) ? LEGAL_DOCS[id] : null;
  });

  protected back(): void {
    if (window.history.length > 1) this.location.back();
    else void this.router.navigateByUrl('/');
  }
}
