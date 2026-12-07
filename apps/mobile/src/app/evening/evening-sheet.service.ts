import { inject, Injectable } from '@angular/core';
import { ModalController } from '@ionic/angular';
import type { DayEntry } from '@telos/shared';
import { EveningSheetComponent } from './evening-sheet.component';

@Injectable({ providedIn: 'root' })
export class EveningSheet {
  private readonly modals = inject(ModalController);

  /** Ouvre la saisie du soir ; renvoie la saisie enregistrée, ou null. */
  async open(date: string): Promise<DayEntry | null> {
    const modal = await this.modals.create({
      component: EveningSheetComponent,
      componentProps: { data: { date } },
      breakpoints: [0, 0.95],
      initialBreakpoint: 0.95,
      cssClass: 'telos-sheet',
    });
    await modal.present();
    const { data, role } = await modal.onWillDismiss<DayEntry>();
    return role === 'saved' && data ? data : null;
  }
}
