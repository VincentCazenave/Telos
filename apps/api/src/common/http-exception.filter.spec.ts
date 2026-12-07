import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { toApiError } from './http-exception.filter.js';

describe('toApiError', () => {
  it('garde le message d’une HttpException', () => {
    expect(toApiError(new ConflictException('Un compte existe déjà'))).toEqual({
      statusCode: 409,
      message: 'Un compte existe déjà',
      error: 'Conflict',
    });
  });

  it('garde la liste de messages de validation', () => {
    expect(
      toApiError(new BadRequestException(['email invalide', 'mot de passe trop court'])),
    ).toEqual({
      statusCode: 400,
      message: ['email invalide', 'mot de passe trop court'],
      error: 'Bad Request',
    });
  });

  it('traite une erreur 404', () => {
    expect(toApiError(new NotFoundException()).statusCode).toBe(404);
  });

  it('convertit une clé dupliquée Mongo en 409', () => {
    expect(toApiError(Object.assign(new Error('E11000'), { code: 11000 }))).toMatchObject({
      statusCode: 409,
      error: 'Conflict',
    });
  });

  it('masque les erreurs inconnues derrière une 500', () => {
    expect(toApiError(new Error('secret interne'))).toEqual({
      statusCode: 500,
      message: 'Erreur interne du serveur',
      error: 'Internal Server Error',
    });
  });
});
