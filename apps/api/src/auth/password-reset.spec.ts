import { describe, expect, it } from 'vitest';
import { newResetCode } from './password-reset.service.js';

describe('code de réinitialisation', () => {
  it('fait 6 chiffres, zéros compris', () => {
    for (let i = 0; i < 200; i += 1) expect(newResetCode()).toMatch(/^\d{6}$/);
  });

  it('varie d’un appel à l’autre', () => {
    const codes = new Set(Array.from({ length: 50 }, () => newResetCode()));
    expect(codes.size).toBeGreaterThan(40);
  });
});
