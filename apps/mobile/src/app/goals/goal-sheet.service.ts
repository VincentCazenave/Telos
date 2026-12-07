import { inject, Injectable } from '@angular/core';
import { ModalController } from '@ionic/angular';
import {
  GoalSheetComponent,
  type GoalSheetData,
  type GoalSheetResult,
} from './goal-sheet.component';

/** Ouvre la bottom sheet d'objectif et renvoie ce qui a changé. */
@Injectable({ providedIn: 'root' })
export class GoalSheet {
  private readonly modals = inject(ModalController);

  async open(data: GoalSheetData): Promise<GoalSheetResult | null> {
    const modal = await this.modals.create({
      component: GoalSheetComponent,
      componentProps: { data },
      breakpoints: [0, 0.9],
      initialBreakpoint: 0.9,
      handle: false,
      cssClass: 'telos-sheet',
    });
    await modal.present();
    const { data: result } = await modal.onWillDismiss<GoalSheetResult>();
    return result ?? null;
  }
}
