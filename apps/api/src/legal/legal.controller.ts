import { Controller, Get, Header, NotFoundException, Param } from '@nestjs/common';
import { isLegalDocId, LEGAL_DOC_IDS, LEGAL_DOCS, type LegalDoc } from '@telos/shared';
import { Public } from '../common/public.decorator.js';

const escape = (text: string): string => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Page HTML autonome, lisible sur téléphone, sans script ni ressource externe. */
export function renderLegal(doc: LegalDoc): string {
  const date = new Date(`${doc.updated}T12:00:00Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const sections = doc.sections
    .map(
      (s) =>
        `<h2>${escape(s.title)}</h2>\n${s.paragraphs.map((p) => `<p>${escape(p)}</p>`).join('\n')}`,
    )
    .join('\n');
  const links = LEGAL_DOC_IDS.filter((id) => id !== doc.id)
    .map((id) => `<a href="/legal/${id}">${escape(LEGAL_DOCS[id].title)}</a>`)
    .join(' · ');
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(doc.title)} · Telos</title>
<style>
:root{color-scheme:light dark;--bg:#f4f1e8;--fg:#1f2a22;--muted:#56625a;--accent:#2f6b4f}
@media (prefers-color-scheme:dark){:root{--bg:#14122b;--fg:#f3f0ff;--muted:#b4aed6;--accent:#9d8cff}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 system-ui,sans-serif}
main{max-width:680px;margin:0 auto;padding:32px 20px 48px}
h1{font-size:28px;line-height:1.2;margin:0 0 4px}h2{font-size:18px;margin:28px 0 8px}
.date{color:var(--muted);margin:0 0 20px}a{color:var(--accent)}footer{margin-top:40px;color:var(--muted)}
</style>
</head>
<body><main>
<h1>${escape(doc.title)}</h1>
<p class="date">Mise à jour le ${escape(date)}</p>
<p>${escape(doc.intro)}</p>
${sections}
<footer>Telos · ${links}</footer>
</main></body>
</html>`;
}

/** CGU et politique de confidentialité publiques : les stores demandent une URL. */
@Controller('legal')
export class LegalController {
  @Public()
  @Get(':doc')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=3600')
  page(@Param('doc') id: string): string {
    if (!isLegalDocId(id)) throw new NotFoundException('Page introuvable');
    return renderLegal(LEGAL_DOCS[id]);
  }
}
