import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Rend une route accessible sans jeton d'accès. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC, true);
