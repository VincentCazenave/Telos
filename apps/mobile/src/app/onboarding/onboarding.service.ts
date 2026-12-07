import { inject, Injectable, signal } from '@angular/core';
import {
  type AuthProvider,
  type CompanionId,
  DEFAULT_REMINDERS,
  periodKeyFor,
  type ReminderSettings,
} from '@telos/shared';
import { type Credentials, AuthService, type RegisterPayload } from '../core/auth.service';
import { Clock } from '../core/clock';
import { GoalsApi } from '../core/goals.api';
import { ThemeService } from '../core/theme.service';

export const ONBOARDING_STEPS = 5;

export interface FinishResult {
  goalFailed: boolean;
}

const REMINDERS_OFF: ReminderSettings = { dayAt: null, eveningAt: null, monthEnabled: false };

/**
 * Onboarding en 5 étapes, avant le compte : compagnon → présentation →
 * premier objectif annuel → rappels → création du compte.
 * Les choix restent en mémoire et sont envoyés à l'inscription.
 */
@Injectable({ providedIn: 'root' })
export class OnboardingService {
  private readonly auth = inject(AuthService);
  private readonly goals = inject(GoalsApi);
  private readonly theme = inject(ThemeService);
  private readonly clock = inject(Clock);

  readonly step = signal(1);
  readonly companion = signal<CompanionId>('grain');
  readonly firstGoal = signal('');
  readonly remindersEnabled = signal(false);

  next(): void {
    this.step.update((s) => Math.min(s + 1, ONBOARDING_STEPS));
  }

  back(): void {
    this.step.update((s) => Math.max(s - 1, 1));
  }

  /** Année en cours dans le fuseau du téléphone, pour le premier objectif. */
  currentYear(): string {
    return periodKeyFor('year', this.clock.now(), this.clock.timeZone());
  }

  /**
   * Crée le compte avec les choix de l'onboarding, puis le premier objectif.
   * Si l'objectif échoue (réseau), le compte reste créé : on ne bloque pas l'utilisateur.
   */
  finish(credentials: Credentials & { name?: string }): Promise<FinishResult> {
    return this.complete(async (profile) => {
      await this.auth.register({ ...credentials, ...profile });
      return true;
    });
  }

  /**
   * Même chose avec Google ou Apple. Si le compte existait déjà, ses réglages
   * sont gardés et le premier objectif n'est pas ajouté.
   */
  finishWith(provider: AuthProvider, idToken: string): Promise<FinishResult> {
    return this.complete(async (profile) => {
      return (await this.auth.social(provider, idToken, profile)).created;
    });
  }

  private async complete(
    signUp: (profile: Omit<RegisterPayload, keyof Credentials>) => Promise<boolean>,
  ): Promise<FinishResult> {
    const created = await signUp({
      companion: this.companion(),
      theme: this.theme.preference(),
      reminders: this.remindersEnabled() ? { ...DEFAULT_REMINDERS } : REMINDERS_OFF,
      timezone: this.clock.timeZone(),
    });
    const title = this.firstGoal().trim();
    let goalCreated = false;
    if (title && created) {
      try {
        await this.goals.create({ title, horizon: 'year', periodKey: this.currentYear() });
        goalCreated = true;
      } catch {
        goalCreated = false;
      }
    }
    this.reset();
    // Objectif voulu mais pas enregistré : l'app prévient sur l'écran Aujourd'hui.
    return { goalFailed: !!title && created && !goalCreated };
  }

  reset(): void {
    this.step.set(1);
    this.firstGoal.set('');
    this.remindersEnabled.set(false);
  }
}
