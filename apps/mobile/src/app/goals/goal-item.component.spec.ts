import { TestBed } from '@angular/core/testing';
import type { Goal } from '@telos/shared';
import { GoalItemComponent } from './goal-item.component';

const goal: Goal = {
  id: 'g1',
  userId: 'u1',
  title: 'Courir 5 km',
  horizon: 'day',
  periodKey: '2026-12-07',
  done: false,
  essential: false,
  order: 0,
  createdAt: 'x',
  updatedAt: 'x',
};

describe('<telos-goal-item>', () => {
  function render(g: Goal, subtitle: string | null = null) {
    const fixture = TestBed.createComponent(GoalItemComponent);
    fixture.componentRef.setInput('goal', g);
    fixture.componentRef.setInput('subtitle', subtitle);
    fixture.detectChanges();
    return fixture;
  }

  it('expose une vraie case à cocher accessible', () => {
    const el = render(goal).nativeElement as HTMLElement;
    const check = el.querySelector('[role="checkbox"]');
    expect(check?.getAttribute('aria-checked')).toBe('false');
    expect(check?.getAttribute('aria-label')).toBe('Cocher : Courir 5 km');
    const done = render({ ...goal, done: true }).nativeElement as HTMLElement;
    expect(done.querySelector('[role="checkbox"]')?.getAttribute('aria-checked')).toBe('true');
  });

  it('émet toggled sur la case et opened sur le titre', () => {
    const fixture = render(goal, 'Mois : Courir 40 km');
    const toggled = jest.fn();
    const opened = jest.fn();
    fixture.componentInstance.toggled.subscribe(toggled);
    fixture.componentInstance.opened.subscribe(opened);
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('.check') as HTMLButtonElement).click();
    (el.querySelector('.body') as HTMLButtonElement).click();
    expect(toggled).toHaveBeenCalledWith(goal);
    expect(opened).toHaveBeenCalledWith(goal);
    expect(el.textContent).toContain('Mois : Courir 40 km');
  });
});
