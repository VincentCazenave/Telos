import { Types } from 'mongoose';

/** Convertit un identifiant reçu dans l'URL ; null s'il n'est pas un ObjectId valide. */
export function toObjectId(id: string): Types.ObjectId | null {
  return /^[a-f0-9]{24}$/i.test(id) ? new Types.ObjectId(id) : null;
}
