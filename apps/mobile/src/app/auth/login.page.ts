import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { COMPANIONS } from '@telos/shared';
import { CompanionComponent } from '../companions/companion.component';
import { errorMessage } from '../core/api-error';
import { AuthService, type Credentials } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { FR } from '../i18n/fr';
import { CredentialsFormComponent } from './credentials-form.component';
import { SocialButtonsComponent } from './social-buttons.component';
import { LegalConsentComponent } from '../legal/legal-consent.component';
import { SocialAuth, SocialCancelledError } from '../core/social-auth';
import type { AuthProvider, User } from '@telos/shared';

@Component({
  selector: 'telos-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent,
    RouterLink,
    CompanionComponent,
    CredentialsFormComponent,
    SocialButtonsComponent,
    LegalConsentComponent,
  ],
  template: `
    <ion-content>
      <main class="wrap">
        <header class="hero">
          <div class="crew" aria-hidden="true">
            @for (c of companions; track c) {
              <telos-companion [companion]="c" [size]="56" still decorative />
            }
          </div>
          <h1 class="telos-display brand">{{ appName }}</h1>
          <p class="telos-caption">{{ t.tagline }}</p>
        </header>

        <h2 class="title">{{ t.loginTitle }}</h2>
        <telos-social-buttons [busy]="busy()" (chosen)="loginWith($event)" />
        <telos-credentials-form
          [submitLabel]="t.login"
          [busy]="busy()"
          [error]="error()"
          (submitted)="login($event)"
        />
        <a class="forgot" routerLink="/mot-de-passe-oublie">{{ t.forgot }}</a>

        <telos-legal-consent />

        <p class="start">
          {{ t.newHere }} <a routerLink="/bienvenue">{{ t.start }}</a>
        </p>
      </main>
    </ion-content>
  `,
  styles: `
    .wrap {
      display: flex;
      flex-direction: column;
      gap: var(--telos-gap);
      max-width: 420px;
      margin: 0 auto;
      padding-top: calc(env(safe-area-inset-top) + 8vh);
    }
    .hero {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      text-align: center;
    }
    .crew {
      display: flex;
      gap: 4px;
    }
    .brand {
      font-size: 40px;
      margin: 4px 0 0;
    }
    .title {
      font-size: 20px;
      margin: 8px 0 0;
    }
    .start {
      text-align: center;
      color: var(--telos-text-muted);
    }
    .forgot {
      align-self: center;
      font-weight: 600;
      margin-top: -4px;
    }
    a {
      color: var(--telos-primary);
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      min-height: 44px;
    }
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly social = inject(SocialAuth);

  protected readonly t = FR.auth;
  protected readonly appName = FR.app.name;
  protected readonly companions = COMPANIONS;
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected login(credentials: Credentials): Promise<void> {
    return this.run(() => this.auth.login(credentials));
  }

  /** Google ou Apple : un compte inconnu est créé avec les réglages par défaut. */
  protected loginWith(provider: AuthProvider): Promise<void> {
    return this.run(async () => {
      const idToken = await this.social.idToken(provider);
      return (await this.auth.social(provider, idToken)).user;
    });
  }

  private async run(signIn: () => Promise<User>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const user = await signIn();
      await this.theme.set(user.theme);
      await this.router.navigateByUrl('/tabs/aujourdhui', { replaceUrl: true });
    } catch (error) {
      if (!(error instanceof SocialCancelledError)) this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
