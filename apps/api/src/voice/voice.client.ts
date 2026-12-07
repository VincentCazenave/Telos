import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { PROPOSAL_SCHEMA } from './voice-extract.js';

/** Fichier reçu par multer (sans dépendre de @types/multer). */
export interface AudioFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

const UNAVAILABLE = 'Je n’ai pas pu écouter ton message. Réessaie ou remplis à la main.';

/**
 * Client d'un service d'IA compatible OpenAI : transcription (Whisper) puis
 * extraction structurée (chat completions + schéma JSON). Par défaut Scaleway
 * Generative APIs, hébergé à Paris ; Mistral fonctionne en changeant l'URL et les modèles.
 */
@Injectable()
export class VoiceClient {
  private readonly log = new Logger(VoiceClient.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  get enabled(): boolean {
    return this.config.get('VOICE_API_KEY', { infer: true }) !== '';
  }

  async transcribe(audio: AudioFile): Promise<string> {
    const form = new FormData();
    const blob = new Blob([new Uint8Array(audio.buffer)], { type: audio.mimetype });
    form.append('file', blob, audio.originalname || 'soiree.m4a');
    form.append('model', this.config.get('VOICE_TRANSCRIBE_MODEL', { infer: true }));
    form.append('language', 'fr');
    form.append('response_format', 'json');
    const res = await this.call('/audio/transcriptions', { body: form });
    const { text } = (await res.json()) as { text?: unknown };
    return typeof text === 'string' ? text.trim() : '';
  }

  async extract(system: string, transcript: string): Promise<unknown> {
    const res = await this.call('/chat/completions', {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.config.get('VOICE_CHAT_MODEL', { infer: true }),
        temperature: 0.1,
        max_tokens: 600,
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'soiree', schema: PROPOSAL_SCHEMA, strict: true },
        },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: `<recit>\n${transcript}\n</recit>` },
        ],
      }),
    });
    const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = data.choices?.[0]?.message?.content;
    try {
      return typeof content === 'string' ? (JSON.parse(content) as unknown) : null;
    } catch {
      return null;
    }
  }

  private async call(
    path: string,
    init: { headers?: Record<string, string>; body: FormData | string },
  ) {
    const base = this.config.get('VOICE_API_BASE', { infer: true });
    let res: Response;
    try {
      res = await fetch(`${base}${path}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.get('VOICE_API_KEY', { infer: true })}`,
          ...init.headers,
        },
        body: init.body,
        signal: AbortSignal.timeout(60_000),
      });
    } catch (error) {
      this.log.warn(`IA vocale injoignable : ${(error as Error).message}`);
      throw new BadGatewayException(UNAVAILABLE);
    }
    if (!res.ok) {
      this.log.warn(`IA vocale ${path} : ${res.status}`);
      throw new BadGatewayException(UNAVAILABLE);
    }
    return res;
  }
}
