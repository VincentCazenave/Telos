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
      opacity?: number;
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
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      fill: string;
      opacity?: number;
      glow?: boolean;
    }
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

type Moods<T> = Record<Mood, T>;

// ——— Grain : une graine. Ses feuilles fanent les jours durs et elle fleurit les bons jours.
const GRAIN_BODY = (fill: string): Shape => ({
  kind: 'ellipse',
  cx: 60,
  cy: 78,
  rx: 38,
  ry: 38,
  fill,
});
const GRAIN: Moods<Shape[]> = {
  1: [
    { kind: 'path', d: 'M60 42 Q60 34 54 30', stroke: '#5E6B45', strokeWidth: 3 },
    { kind: 'path', d: 'M54 30 C42 26 24 32 18 48 C32 48 46 42 54 30 Z', fill: '#9C9A5A' },
    { kind: 'path', d: 'M54 30 C66 26 82 32 86 44 C74 46 62 40 54 30 Z', fill: '#8A8650' },
    GRAIN_BODY('#D9BE85'),
  ],
  2: [
    { kind: 'line', x1: 60, y1: 42, x2: 58, y2: 30, stroke: '#2F6B4F', strokeWidth: 3 },
    { kind: 'path', d: 'M58 30 C46 28 34 34 30 44 C42 46 52 40 58 30 Z', fill: '#76A06A' },
    { kind: 'path', d: 'M58 30 C66 22 78 20 84 24 C78 32 66 34 58 30 Z', fill: '#5A8F5E' },
    GRAIN_BODY('#E2C586'),
  ],
  3: [
    { kind: 'path', d: 'M60 30 C52 20 38 18 32 24 C40 32 52 33 60 30 Z', fill: '#5FA36F' },
    { kind: 'path', d: 'M60 30 C68 18 84 16 90 22 C82 32 68 34 60 30 Z', fill: '#3E8E5C' },
    { kind: 'line', x1: 60, y1: 30, x2: 60, y2: 42, stroke: '#2F6B4F', strokeWidth: 3 },
    GRAIN_BODY('#E8C987'),
  ],
  4: [
    { kind: 'path', d: 'M60 32 C50 12 30 8 24 16 C32 32 48 34 60 32 Z', fill: '#5FA36F' },
    { kind: 'path', d: 'M60 32 C70 8 92 4 98 14 C90 32 72 36 60 32 Z', fill: '#3E8E5C' },
    { kind: 'line', x1: 60, y1: 30, x2: 60, y2: 42, stroke: '#2F6B4F', strokeWidth: 3 },
    GRAIN_BODY('#E8C987'),
  ],
  5: [
    { kind: 'path', d: 'M60 34 C48 12 24 6 16 16 C26 34 46 38 60 34 Z', fill: '#5FA36F' },
    { kind: 'path', d: 'M60 34 C72 6 98 0 106 12 C96 34 74 38 60 34 Z', fill: '#3E8E5C' },
    { kind: 'line', x1: 60, y1: 18, x2: 60, y2: 42, stroke: '#2F6B4F', strokeWidth: 3 },
    { kind: 'circle', cx: 60, cy: 6, r: 6, fill: '#F2A0A8' },
    { kind: 'circle', cx: 53, cy: 13, r: 6, fill: '#F2A0A8' },
    { kind: 'circle', cx: 67, cy: 13, r: 6, fill: '#F2A0A8' },
    { kind: 'circle', cx: 60, cy: 18, r: 6, fill: '#F2A0A8' },
    { kind: 'circle', cx: 60, cy: 12, r: 4, fill: '#F2C14E' },
    GRAIN_BODY('#EECF8C'),
  ],
};

// ——— Tico : une flamme. Simple braise qui fume les jours durs, grand feu les bons jours.
const TICO: Moods<Shape[]> = {
  1: [
    {
      kind: 'path',
      d: 'M60 46 Q53 38 60 30 Q67 22 60 14',
      stroke: '#9A938B',
      strokeWidth: 3,
      opacity: 0.6,
    },
    {
      kind: 'path',
      d: 'M60 50 C66 60 92 64 92 84 C92 100 78 112 60 112 C42 112 28 100 28 84 C28 70 40 66 46 56 C50 62 56 58 60 50 Z',
      fill: '#B9643F',
    },
    {
      kind: 'path',
      d: 'M60 74 C64 80 74 84 74 94 C74 102 68 106 60 106 C52 106 46 102 46 94 C46 86 54 82 60 74 Z',
      fill: '#D98C55',
    },
  ],
  2: [
    {
      kind: 'path',
      d: 'M60 30 C68 44 94 54 94 78 C94 98 79 112 60 112 C41 112 26 98 26 78 C26 62 38 54 44 42 C48 50 54 48 56 40 C57 36 58 34 60 30 Z',
      fill: '#D9673A',
    },
    {
      kind: 'path',
      d: 'M60 56 C65 64 78 70 78 86 C78 98 70 106 60 106 C50 106 42 98 42 86 C42 74 52 68 60 56 Z',
      fill: '#EE9A55',
    },
  ],
  3: [
    {
      kind: 'path',
      d: 'M60 18 C69 34 96 46 96 76 C96 97 80 112 60 112 C40 112 24 97 24 76 C24 58 36 50 42 36 C47 46 53 44 55 35 C57 28 58 24 60 18 Z',
      fill: '#E46C3D',
    },
    {
      kind: 'path',
      d: 'M60 48 C66 58 80 64 80 82 C80 96 71 105 60 105 C49 105 40 96 40 82 C40 68 51 62 60 48 Z',
      fill: '#F2A65A',
    },
  ],
  4: [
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
  5: [
    { kind: 'path', d: 'M26 64 C14 54 12 38 18 28 C22 42 30 50 34 56 Z', fill: '#F2A65A' },
    { kind: 'path', d: 'M94 64 C106 54 108 38 102 28 C98 42 90 50 86 56 Z', fill: '#F2A65A' },
    {
      kind: 'path',
      d: 'M60 -4 C72 20 100 38 100 72 C100 96 82 112 60 112 C38 112 20 96 20 72 C20 52 32 42 38 24 C45 38 52 36 54 24 C56 14 58 6 60 -4 Z',
      fill: '#F07A3A',
    },
    {
      kind: 'path',
      d: 'M60 32 C67 46 84 56 84 78 C84 94 73 105 60 105 C47 105 36 94 36 78 C36 62 50 54 60 32 Z',
      fill: '#FFD27A',
      glow: true,
    },
  ],
};

// ——— Nuée : un nuage. Gris et pluvieux les jours durs, blanc et ensoleillé les bons jours.
const cloud = (back: string, front: string, bumps: [number, number, number][]): Shape[] => [
  ...bumps.map(([cx, cy, r]): Shape => ({ kind: 'circle', cx, cy, r, fill: back })),
  { kind: 'rect', x: 22, y: 58, width: 76, height: 44, rx: 22, fill: front },
  { kind: 'circle', cx: 60, cy: 76, r: 27, fill: front },
];
const RAIN = (x: number, y: number): Shape => ({
  kind: 'path',
  d: `M${x} ${y} l-3 8`,
  stroke: '#5B8FD6',
  strokeWidth: 3,
});
const NUEE: Moods<Shape[]> = {
  1: [
    ...cloud('#A9B2C6', '#BCC4D6', [
      [34, 76, 20],
      [86, 76, 20],
      [50, 62, 19],
      [72, 60, 18],
    ]),
    RAIN(44, 106),
    RAIN(60, 108),
    RAIN(76, 106),
  ],
  2: [
    ...cloud('#B9C4DE', '#CCD5EA', [
      [34, 72, 21],
      [86, 72, 21],
      [50, 54, 20],
      [72, 52, 19],
    ]),
    RAIN(60, 108),
  ],
  3: cloud('#C9D6F5', '#DCE4F8', [
    [34, 70, 22],
    [86, 70, 22],
    [52, 48, 22],
    [72, 46, 20],
  ]),
  4: cloud('#C9D6F5', '#DCE4F8', [
    [32, 68, 23],
    [88, 68, 23],
    [48, 46, 22],
    [74, 42, 22],
    [60, 34, 16],
  ]),
  5: [
    { kind: 'circle', cx: 98, cy: 24, r: 13, fill: '#F2C14E', glow: true },
    ...cloud('#E3EAFB', '#F4F7FE', [
      [28, 66, 24],
      [92, 66, 24],
      [44, 42, 22],
      [76, 38, 23],
      [60, 28, 18],
    ]),
  ],
};

// ——— Lumi : une luciole. Ailes repliées et lumière éteinte les jours durs, elle rayonne les bons jours.
const wings = (cx: number, cy: number, rotate: number, opacity: number, rx = 20): Shape[] => [
  { kind: 'ellipse', cx, cy, rx, ry: 12, fill: '#FFFFFF', opacity, rotate: -rotate },
  { kind: 'ellipse', cx: 120 - cx, cy, rx, ry: 12, fill: '#FFFFFF', opacity, rotate },
];
const antennae = (d: string, tips: [number, number], tip: string): Shape[] => [
  { kind: 'path', d, stroke: '#6B5B4E', strokeWidth: 3 },
  { kind: 'circle', cx: tips[0], cy: tips[1], r: 4, fill: tip },
  { kind: 'circle', cx: 120 - tips[0], cy: tips[1], r: 4, fill: tip },
];
const LUMI_BODY = (fill: string): Shape => ({
  kind: 'ellipse',
  cx: 60,
  cy: 78,
  rx: 36,
  ry: 38,
  fill,
});
const tail = (fill: string, glow: boolean, rx = 20): Shape => ({
  kind: 'ellipse',
  cx: 60,
  cy: 104,
  rx,
  ry: 9,
  fill,
  glow,
});
const LUMI: Moods<Shape[]> = {
  1: [
    ...wings(36, 82, -60, 0.5, 18),
    ...antennae('M50 42 Q38 32 26 42 M70 42 Q82 32 94 42', [26, 42], '#B8A890'),
    LUMI_BODY('#D9B24A'),
    tail('#CFC6A8', false),
  ],
  2: [
    ...wings(32, 66, -10, 0.6),
    ...antennae('M50 38 Q42 28 34 30 M70 38 Q78 28 86 30', [34, 30], '#D9B24A'),
    LUMI_BODY('#E5BA4A'),
    tail('#EBD9A0', false),
  ],
  3: [
    ...wings(30, 58, 10, 0.7),
    ...antennae('M50 36 Q44 18 36 16 M70 36 Q76 18 84 16', [36, 16], '#F2C14E'),
    LUMI_BODY('#F2C14E'),
    tail('#FFE59A', false),
  ],
  4: [
    ...wings(30, 54, 25, 0.75),
    ...antennae('M50 36 Q44 18 36 16 M70 36 Q76 18 84 16', [36, 16], '#F2C14E'),
    LUMI_BODY('#F2C14E'),
    tail('#FFE59A', true),
  ],
  5: [
    { kind: 'circle', cx: 60, cy: 74, r: 54, fill: '#FFE59A', opacity: 0.35 },
    ...wings(26, 42, 40, 0.85, 22),
    ...antennae('M50 36 Q46 14 38 8 M70 36 Q74 14 82 8', [38, 8], '#FFE59A'),
    LUMI_BODY('#F5C84F'),
    tail('#FFF0B8', true, 24),
  ],
};

/** Silhouette de chaque compagnon pour chacune des 5 humeurs. */
export const BODIES: Record<CompanionId, Moods<Shape[]>> = {
  grain: GRAIN,
  tico: TICO,
  nuee: NUEE,
  lumi: LUMI,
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
