import type { CompanionId, Mood } from '@telos/shared';

/**
 * Dessins des compagnons (viewBox 120 × 120), repris des maquettes.
 * Ce sont des illustrations : leurs couleurs sont les mêmes dans les deux thèmes
 * et ne passent donc pas par les variables CSS.
 */
export type Shape =
  | {
      kind: 'path';
      d: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      glow?: boolean;
    }
  | {
      kind: 'ellipse';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill: string;
      opacity?: number;
      rotate?: number;
      glow?: boolean;
    }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: string; opacity?: number }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; rx: number; fill: string }
  | {
      kind: 'line';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke: string;
      strokeWidth: number;
    };

export const FACE_COLOR = '#1F2A22';
export const CHEEK_COLOR = '#E07A4F';

export const BODIES: Record<CompanionId, Shape[]> = {
  grain: [
    { kind: 'path', d: 'M60 32 C50 12 30 8 24 16 C32 32 48 34 60 32 Z', fill: '#5FA36F' },
    { kind: 'path', d: 'M60 32 C70 8 92 4 98 14 C90 32 72 36 60 32 Z', fill: '#3E8E5C' },
    { kind: 'line', x1: 60, y1: 30, x2: 60, y2: 42, stroke: '#2F6B4F', strokeWidth: 3 },
    { kind: 'ellipse', cx: 60, cy: 78, rx: 38, ry: 38, fill: '#E8C987' },
  ],
  tico: [
    {
      kind: 'path',
      d: 'M60 6 C70 26 98 40 98 74 C98 96 81 112 60 112 C39 112 22 96 22 74 C22 56 34 46 40 30 C46 42 52 40 54 30 C56 22 58 14 60 6 Z',
      fill: '#E8703F',
    },
    {
      kind: 'path',
      d: 'M60 40 C66 52 82 60 82 80 C82 94 72 104 60 104 C48 104 38 94 38 80 C38 66 50 58 60 40 Z',
      fill: '#F2A65A',
      glow: true,
    },
  ],
  nuee: [
    { kind: 'circle', cx: 34, cy: 70, r: 22, fill: '#C9D6F5' },
    { kind: 'circle', cx: 86, cy: 70, r: 22, fill: '#C9D6F5' },
    { kind: 'circle', cx: 52, cy: 48, r: 22, fill: '#C9D6F5' },
    { kind: 'circle', cx: 72, cy: 46, r: 20, fill: '#C9D6F5' },
    { kind: 'rect', x: 22, y: 56, width: 76, height: 46, rx: 23, fill: '#DCE4F8' },
    { kind: 'circle', cx: 60, cy: 74, r: 28, fill: '#DCE4F8' },
  ],
  lumi: [
    {
      kind: 'ellipse',
      cx: 30,
      cy: 54,
      rx: 20,
      ry: 12,
      fill: '#FFFFFF',
      opacity: 0.75,
      rotate: -25,
    },
    { kind: 'ellipse', cx: 90, cy: 54, rx: 20, ry: 12, fill: '#FFFFFF', opacity: 0.75, rotate: 25 },
    {
      kind: 'path',
      d: 'M50 36 Q44 18 36 16 M70 36 Q76 18 84 16',
      stroke: '#6B5B4E',
      strokeWidth: 3,
    },
    { kind: 'circle', cx: 36, cy: 16, r: 4, fill: '#F2C14E' },
    { kind: 'circle', cx: 84, cy: 16, r: 4, fill: '#F2C14E' },
    { kind: 'ellipse', cx: 60, cy: 78, rx: 36, ry: 38, fill: '#F2C14E' },
    { kind: 'ellipse', cx: 60, cy: 104, rx: 20, ry: 9, fill: '#FFE59A', glow: true },
  ],
};

export interface MoodPose {
  /** Silhouette : tassée les jours durs, étirée les bons jours. */
  transform: string;
  shadowRx: number;
  eyeRy: number;
  mouth: string;
  mouthFilled: boolean;
  tear: boolean;
  sparkles: boolean;
}

export const POSES: Record<Mood, MoodPose> = {
  1: {
    transform: 'translate(60 114) scale(1.12 0.8) translate(-60 -114)',
    shadowRx: 34,
    eyeRy: 2.5,
    mouth: 'M51 91 Q60 82 69 91',
    mouthFilled: false,
    tear: true,
    sparkles: false,
  },
  2: {
    transform: 'translate(60 114) scale(1.05 0.9) rotate(4) translate(-60 -114)',
    shadowRx: 30,
    eyeRy: 4,
    mouth: 'M52 89 Q60 85 68 89',
    mouthFilled: false,
    tear: false,
    sparkles: false,
  },
  3: {
    transform: '',
    shadowRx: 28,
    eyeRy: 5,
    mouth: 'M52 87 L68 87',
    mouthFilled: false,
    tear: false,
    sparkles: false,
  },
  4: {
    transform: 'translate(60 114) scale(0.97 1.04) translate(-60 -114)',
    shadowRx: 26,
    eyeRy: 5.5,
    mouth: 'M50 85 Q60 93 70 85',
    mouthFilled: false,
    tear: false,
    sparkles: false,
  },
  5: {
    transform: 'translate(60 108) scale(0.93 1.1) rotate(-5) translate(-60 -114)',
    shadowRx: 20,
    eyeRy: 6,
    mouth: 'M48 83 Q60 99 72 83 Z',
    mouthFilled: true,
    tear: false,
    sparkles: true,
  },
};

export const TEAR_PATH = 'M44 84 C42 89 44 92 46 92 C48 92 50 89 46 84 Z';
export const TEAR_COLOR = '#5B8FD6';
export const SPARKLES_PATH =
  'M100 26 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z M18 40 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2 Z';
export const SPARKLES_COLOR = '#E0A93B';
