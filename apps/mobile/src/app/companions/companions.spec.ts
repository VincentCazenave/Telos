import { TestBed } from '@angular/core/testing';
import { COMPANIONS, LIMITS, MOODS } from '@telos/shared';
import { POSES } from './companion-art';
import { CompanionComponent } from './companion.component';
import { COMPANION_INFO } from './companions';

describe('compagnons', () => {
  it('chaque compagnon a toutes ses répliques, non vides et assez courtes pour une notification', () => {
    for (const id of COMPANIONS) {
      const { texts } = COMPANION_INFO[id];
      const flat = [
        texts.pitch,
        texts.intro,
        texts.firstGoal,
        texts.reminders,
        texts.account,
        texts.firstDay,
        texts.greeting,
        texts.tooManyGoals,
        texts.allDone,
        texts.eveningPrompt,
      ];
      flat.forEach((line) => expect(line.trim().length).toBeGreaterThan(10));
      for (const n of Object.values(texts.notifications)) {
        expect(n.title).toBe(COMPANION_INFO[id].name);
        expect(n.body.length).toBeLessThanOrEqual(LIMITS.dayNoteMax);
      }
    }
  });

  it('la silhouette change d’une humeur à l’autre', () => {
    const transforms = MOODS.map((m) => POSES[m].transform);
    expect(new Set(transforms).size).toBe(5);
    expect(POSES[1].tear).toBe(true);
    expect(POSES[5].sparkles).toBe(true);
  });

  describe('<telos-companion>', () => {
    function render(inputs: Record<string, unknown>): HTMLElement {
      const fixture = TestBed.createComponent(CompanionComponent);
      for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    }

    it('annonce le nom et l’humeur aux lecteurs d’écran', () => {
      const svg = render({ companion: 'nuee', mood: 5 }).querySelector('svg');
      expect(svg?.getAttribute('role')).toBe('img');
      expect(svg?.getAttribute('aria-label')).toBe('Nuée, humeur super');
    });

    it('se cache aux lecteurs d’écran quand il est décoratif', () => {
      const svg = render({ companion: 'tico', decorative: true }).querySelector('svg');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.hasAttribute('aria-label')).toBe(false);
    });

    it('affiche la larme les jours durs et les étincelles les bons jours', () => {
      expect(render({ companion: 'grain', mood: 1 }).querySelector('.tear')).not.toBeNull();
      expect(render({ companion: 'grain', mood: 1 }).querySelector('.sparkles')).toBeNull();
      expect(render({ companion: 'lumi', mood: 5 }).querySelector('.sparkles')).not.toBeNull();
    });

    it('prend la taille demandée', () => {
      const host = render({ companion: 'grain', size: 120 });
      expect(host.querySelector('svg')?.getAttribute('width')).toBe('120');
    });
  });
});
