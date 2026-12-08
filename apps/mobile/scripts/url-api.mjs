// Remplace l'URL de l'API de production dans environment.ts (utilisé par les workflows de build).
// Usage : API_URL=https://… node scripts/url-api.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const url = process.env.API_URL;
if (!url || !/^https:\/\//.test(url)) {
  console.error('API_URL manquante ou pas en https (variable du dépôt API_URL).');
  process.exit(1);
}
const path = new URL('../src/environments/environment.ts', import.meta.url);
const source = readFileSync(path, 'utf8');
writeFileSync(path, source.replace(/apiUrl: '[^']*'/, `apiUrl: '${url.replace(/'/g, '')}'`));
console.log(`apiUrl = ${url}`);
