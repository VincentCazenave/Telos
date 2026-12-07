import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { VoiceEveningProposal, VoiceStatus } from '@telos/shared';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './api';

/** Saisie vocale du soir : l'audio part au serveur, qui renvoie une proposition. */
@Injectable({ providedIn: 'root' })
export class VoiceApi {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  private status: Promise<boolean> | null = null;

  /** Le serveur a-t-il un service vocal configuré ? (mis en cache) */
  enabled(): Promise<boolean> {
    this.status ??= firstValueFrom(this.http.get<VoiceStatus>(`${this.api}/voice/status`))
      .then((s) => s.enabled)
      .catch(() => {
        this.status = null;
        return false;
      });
    return this.status;
  }

  evening(date: string, audio: Blob): Promise<VoiceEveningProposal> {
    const form = new FormData();
    form.append('date', date);
    const ext = audio.type.includes('webm') ? 'webm' : audio.type.includes('ogg') ? 'ogg' : 'm4a';
    form.append('audio', audio, `soiree.${ext}`);
    return firstValueFrom(this.http.post<VoiceEveningProposal>(`${this.api}/voice/evening`, form));
  }
}
