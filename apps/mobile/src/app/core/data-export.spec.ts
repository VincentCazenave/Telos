import type { AccountExport } from '@telos/shared';
import { exportFileName, exportJson } from './data-export';

describe('export des données', () => {
  it('nomme le fichier avec la date du jour', () => {
    expect(exportFileName(new Date(2026, 0, 5, 23, 0))).toBe('telos-export-2026-01-05.json');
  });

  it('écrit un JSON lisible et relisible', () => {
    const data = {
      format: 'telos-export',
      version: 1,
      exportedAt: '2026-12-08T10:00:00.000Z',
      goals: [],
      days: [],
      reviews: [],
    } as unknown as AccountExport;
    const json = exportJson(data);
    expect(json).toContain('\n  "format": "telos-export"');
    expect(JSON.parse(json)).toEqual(data);
  });
});
