import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { type Horizon, isHorizon, isValidPeriodKey } from '@telos/shared';
import { registerDecorator, type ValidationArguments } from 'class-validator';

const FORMATS: Record<Horizon, string> = { year: 'YYYY', month: 'YYYY-MM', day: 'YYYY-MM-DD' };

/**
 * Valide une clé de période. L'horizon est fixe, ou lu sur un autre champ du DTO
 * (ex. `@IsPeriodKey((o) => o.horizon)`).
 */
export function IsPeriodKey(horizon: Horizon | ((dto: Record<string, unknown>) => unknown)) {
  const resolve = (args: ValidationArguments): Horizon | null => {
    const h =
      typeof horizon === 'function' ? horizon(args.object as Record<string, unknown>) : horizon;
    return isHorizon(h) ? h : null;
  };
  return (target: object, propertyName: string): void => {
    registerDecorator({
      name: 'isPeriodKey',
      target: target.constructor,
      propertyName,
      validator: {
        validate: (value: unknown, args: ValidationArguments) => {
          const h = resolve(args);
          return h !== null && typeof value === 'string' && isValidPeriodKey(h, value);
        },
        defaultMessage: (args: ValidationArguments) => {
          const h = resolve(args);
          return h
            ? `${args.property} doit être une période ${FORMATS[h]} valide`
            : `${args.property} : horizon inconnu`;
        },
      },
    });
  };
}

/** Pipe de paramètre de route : `@Param('date', new PeriodKeyPipe('day'))`. */
export class PeriodKeyPipe implements PipeTransform<string, string> {
  constructor(private readonly horizon: Horizon) {}

  transform(value: string): string {
    if (!isValidPeriodKey(this.horizon, value)) {
      throw new BadRequestException(`Période invalide, format attendu ${FORMATS[this.horizon]}`);
    }
    return value;
  }
}
