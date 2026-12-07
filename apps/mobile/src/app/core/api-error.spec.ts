import { HttpErrorResponse } from '@angular/common/http';
import { FR } from '../i18n/fr';
import { errorMessage } from './api-error';

describe('errorMessage', () => {
  it('reprend le message de l’API', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: {
        statusCode: 409,
        message: 'Un compte existe déjà avec cet email',
        error: 'Conflict',
      },
    });
    expect(errorMessage(error)).toBe('Un compte existe déjà avec cet email');
  });

  it('joint les messages de validation', () => {
    const error = new HttpErrorResponse({ status: 400, error: { message: ['a', 'b'] } });
    expect(errorMessage(error)).toBe('a\nb');
  });

  it('explique une absence de réseau', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toBe(FR.errors.network);
  });

  it('ne montre pas le détail d’une erreur serveur', () => {
    const error = new HttpErrorResponse({ status: 500, error: { message: 'stack trace' } });
    expect(errorMessage(error)).toBe(FR.errors.unknown);
  });
});
