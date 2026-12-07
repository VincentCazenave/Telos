import type { CompanionId } from '@telos/shared';
import type { CompanionTexts } from './companion-texts';
import { GRAIN } from './texts/grain';
import { LUMI } from './texts/lumi';
import { NUEE } from './texts/nuee';
import { TICO } from './texts/tico';

export interface CompanionInfo {
  id: CompanionId;
  name: string;
  /** « une graine », « une petite flamme »… */
  nature: string;
  trait: string;
  /** Variable CSS de l'accent (clair / sombre). */
  accentVar: string;
  texts: CompanionTexts;
}

export const COMPANION_INFO: Record<CompanionId, CompanionInfo> = {
  grain: {
    id: 'grain',
    name: 'Grain',
    nature: 'une graine',
    trait: 'patient, jardinier',
    accentVar: '--telos-accent-grain',
    texts: GRAIN,
  },
  tico: {
    id: 'tico',
    name: 'Tico',
    nature: 'une petite flamme',
    trait: 'énergique, coach',
    accentVar: '--telos-accent-tico',
    texts: TICO,
  },
  nuee: {
    id: 'nuee',
    name: 'Nuée',
    nature: 'un petit nuage',
    trait: 'rêveuse, introspective',
    accentVar: '--telos-accent-nuee',
    texts: NUEE,
  },
  lumi: {
    id: 'lumi',
    name: 'Lumi',
    nature: 'une luciole',
    trait: 'curieuse, joueuse',
    accentVar: '--telos-accent-lumi',
    texts: LUMI,
  },
};

export const companionInfo = (id: CompanionId): CompanionInfo => COMPANION_INFO[id];
