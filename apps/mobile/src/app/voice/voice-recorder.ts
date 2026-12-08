import { Injectable, signal } from '@angular/core';
import { LIMITS } from '@telos/shared';

/** Formats essayés dans l'ordre : m4a (iPhone), puis webm/ogg (Android, Chrome). */
const TYPES = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];

export class MicrophoneDeniedError extends Error {
  constructor() {
    super('Micro refusé');
  }
}

/**
 * Enregistre la voix avec MediaRecorder (WebView iOS 14.5+ et Android) :
 * pas de plugin natif. Au bout de `LIMITS.voiceMaxSeconds`, `onLimit` est appelé pour que
 * l'écran arrête et envoie l'enregistrement (sinon il est arrêté et perdu).
 */
@Injectable({ providedIn: 'root' })
export class VoiceRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private done: ((blob: Blob) => void) | null = null;

  readonly seconds = signal(0);
  readonly recording = signal(false);
  readonly maxSeconds = LIMITS.voiceMaxSeconds;

  supported(): boolean {
    return (
      typeof MediaRecorder !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices?.getUserMedia
    );
  }

  async start(onLimit?: () => void): Promise<void> {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      throw new MicrophoneDeniedError();
    }
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    this.recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    this.chunks = [];
    this.recorder.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    this.recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(this.chunks, {
        type: this.recorder?.mimeType || mimeType || 'audio/mp4',
      });
      this.done?.(blob);
      this.done = null;
    };
    this.recorder.start(1000);
    this.seconds.set(0);
    this.recording.set(true);
    this.timer = setInterval(() => {
      this.seconds.update((s) => s + 1);
      if (this.seconds() < this.maxSeconds) return;
      if (onLimit) {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        onLimit();
      } else {
        void this.stop();
      }
    }, 1000);
  }

  /** Arrête et renvoie l'enregistrement. */
  stop(): Promise<Blob> {
    return new Promise((resolve) => {
      if (!this.recorder || this.recorder.state === 'inactive') {
        resolve(new Blob());
        return;
      }
      this.done = resolve;
      this.cleanup();
      this.recorder.stop();
    });
  }

  /** Abandon (fermeture de la feuille). */
  cancel(): void {
    this.done = null;
    this.cleanup();
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
  }

  private cleanup(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.recording.set(false);
  }
}
