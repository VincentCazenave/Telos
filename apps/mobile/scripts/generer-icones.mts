/**
 * Génère les images sources de l'icône et de l'écran de démarrage (dossier assets/)
 * à partir du dessin de Grain, puis `npx capacitor-assets generate` produit toutes les tailles.
 * Lancement : `npm run icones -w @telos/mobile` (Node 24).
 */
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import {
  BODIES,
  CHEEK_COLOR,
  FACE_COLOR,
  POSES,
  SPARKLES_COLOR,
  SPARKLES_PATH,
  type Shape,
} from '../src/app/companions/companion-art.ts';

const CLAIR = '#F4F1E8';
const SOMBRE = '#14122B';
const MOOD = 5;

const shape = (s: Shape): string => {
  switch (s.kind) {
    case 'path':
      return `<path d="${s.d}" fill="${s.fill ?? 'none'}"${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.strokeWidth}"` : ''}${s.opacity ? ` opacity="${s.opacity}"` : ''} stroke-linecap="round"/>`;
    case 'ellipse':
      return `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="${s.fill}"${s.opacity ? ` opacity="${s.opacity}"` : ''}${s.rotate ? ` transform="rotate(${s.rotate} ${s.cx} ${s.cy})"` : ''}/>`;
    case 'circle':
      return `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="${s.fill}"${s.opacity ? ` opacity="${s.opacity}"` : ''}/>`;
    case 'rect':
      return `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${s.rx}" fill="${s.fill}"/>`;
    case 'line':
      return `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${s.stroke}" stroke-width="${s.strokeWidth}" stroke-linecap="round"/>`;
  }
};

/** Grain heureux, dans un carré de 120 × 120. */
function grain(): string {
  const pose = POSES[MOOD];
  return `<g transform="${pose.transform}">
    ${BODIES.grain[MOOD].map(shape).join('')}
    <circle cx="40" cy="84" r="5" fill="${CHEEK_COLOR}" opacity="0.45"/>
    <circle cx="80" cy="84" r="5" fill="${CHEEK_COLOR}" opacity="0.45"/>
    <ellipse cx="50" cy="72" rx="4.5" ry="${pose.eyeRy}" fill="${FACE_COLOR}"/>
    <ellipse cx="70" cy="72" rx="4.5" ry="${pose.eyeRy}" fill="${FACE_COLOR}"/>
    <path d="${pose.mouth}" stroke="${FACE_COLOR}" stroke-width="3" stroke-linecap="round" fill="${pose.mouthFilled ? FACE_COLOR : 'none'}"/>
  </g>
  <path d="${SPARKLES_PATH}" fill="${SPARKLES_COLOR}"/>`;
}

/** Image carrée `size` px, Grain occupant `ratio` de la largeur, centré. */
function svg(size: number, ratio: number, background?: string): Buffer {
  const scale = (size * ratio) / 120;
  const offset = (size - 120 * scale) / 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : ''}
    <g transform="translate(${offset} ${offset + 13 * scale}) scale(${scale})">${grain()}</g>
  </svg>`);
}

const out = new URL('../assets/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const png = (buf: Buffer, name: string) =>
  sharp(buf)
    .png()
    .toFile(out + name);

await Promise.all([
  png(svg(1024, 0.72, CLAIR), 'icon-only.png'),
  // Icône adaptative Android : le système rogne jusqu'à 1/3 des bords.
  png(svg(1024, 0.5), 'icon-foreground.png'),
  png(svg(1024, 0, CLAIR), 'icon-background.png'),
  png(svg(2732, 0.22, CLAIR), 'splash.png'),
  png(svg(2732, 0.22, SOMBRE), 'splash-dark.png'),
]);
console.log(`Images sources écrites dans ${out}`);
