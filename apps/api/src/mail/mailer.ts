import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Envoi d'emails par Scaleway Transactional Email (France). Sans configuration :
 * en développement, l'email est écrit dans la console ; en production, il n'est pas envoyé.
 */
@Injectable()
export class Mailer {
  private readonly log = new Logger(Mailer.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  async send(mail: Mail): Promise<boolean> {
    const key = this.config.get('SCW_TEM_SECRET_KEY', { infer: true });
    const project = this.config.get('SCW_TEM_PROJECT_ID', { infer: true });
    const from = this.config.get('MAIL_FROM', { infer: true });
    if (!key || !project || !from) {
      if (this.config.get('NODE_ENV', { infer: true }) === 'development') {
        this.log.log(`[email non envoyé, dev] À ${mail.to} : ${mail.subject}\n${mail.text}`);
      } else {
        this.log.warn(
          'Email non envoyé : SCW_TEM_SECRET_KEY, SCW_TEM_PROJECT_ID ou MAIL_FROM manquant',
        );
      }
      return false;
    }
    try {
      const res = await fetch(
        'https://api.scaleway.com/transactional-email/v1alpha1/regions/fr-par/emails',
        {
          method: 'POST',
          headers: { 'X-Auth-Token': key, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: { name: 'Telos', email: from },
            to: [{ email: mail.to }],
            subject: mail.subject,
            text: mail.text,
            html: mail.html,
            project_id: project,
          }),
          signal: AbortSignal.timeout(15_000),
        },
      );
      if (!res.ok) this.log.warn(`Email refusé par Scaleway : ${res.status}`);
      return res.ok;
    } catch (error) {
      this.log.warn(`Email : ${(error as Error).message}`);
      return false;
    }
  }
}
