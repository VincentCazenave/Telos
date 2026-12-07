import { LEGAL_DOCS } from '@telos/shared';
import { describe, expect, it } from 'vitest';
import { renderLegal } from './legal.controller.js';

describe('pages légales', () => {
  it('rend une page HTML complète, en français, avec les liens croisés', () => {
    const html = renderLegal(LEGAL_DOCS.confidentialite);
    expect(html).toMatch(/^<!DOCTYPE html>/);
    expect(html).toContain('<html lang="fr">');
    expect(html).toContain('Politique de confidentialité');
    expect(html).toContain('href="/legal/cgu"');
    expect(html).not.toContain('<script');
  });

  it('échappe le contenu', () => {
    const html = renderLegal({
      ...LEGAL_DOCS.cgu,
      intro: '<img src=x onerror=alert(1)>',
    });
    expect(html).not.toContain('<img');
    expect(html).toContain('&#60;img');
  });
});
