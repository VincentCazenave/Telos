import type { VoiceEveningProposal } from '@telos/shared';
import { FR } from '../i18n/fr';

const t = FR.voice;

/** « l’humeur, la note et 2 objectifs cochés », ou null si rien n'a été compris. */
export function voiceSummary(p: VoiceEveningProposal): string | null {
  const parts = [
    ...(p.mood ? [t.parts.mood] : []),
    ...(p.note ? [t.parts.note] : []),
    ...(p.doneGoalIds.length ? [t.parts.done(p.doneGoalIds.length)] : []),
    ...(p.tomorrowGoals.length ? [t.parts.tomorrow(p.tomorrowGoals.length)] : []),
  ];
  if (parts.length === 0) return null;
  const text =
    parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} et ${parts.at(-1)}`;
  return t.filled(text);
}

/** 75 → « 1:15 ». */
export function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
