import { inject, Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { AccountExport } from '@telos/shared';
import { Clock } from './clock';
import { UsersApi } from './users.api';

/** Nom du fichier exporté, daté : telos-export-2026-12-08.json. */
export function exportFileName(now: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `telos-export-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export function exportJson(data: AccountExport): string {
  return JSON.stringify(data, null, 2);
}

/**
 * Export des données : un fichier JSON que l'utilisateur garde ou partage
 * (feuille de partage du téléphone, téléchargement dans un navigateur).
 */
@Injectable({ providedIn: 'root' })
export class DataExport {
  private readonly users = inject(UsersApi);
  private readonly clock = inject(Clock);

  async run(): Promise<void> {
    const name = exportFileName(this.clock.now());
    const json = exportJson(await this.users.export());
    if (Capacitor.isNativePlatform()) {
      // Dossier cache : le fichier ne reste que le temps du partage.
      const { uri } = await Filesystem.writeFile({
        path: name,
        data: json,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      await Share.share({ title: name, files: [uri] });
      return;
    }
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
