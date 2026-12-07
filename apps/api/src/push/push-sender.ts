import { connect } from 'node:http2';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NotificationText, PushPlatform } from '@telos/shared';
import { importPKCS8, SignJWT } from 'jose';
import type { Env } from '../config/env.js';

export interface PushMessage extends NotificationText {
  /** Écran ouvert au tap. */
  route: string;
}

/** Résultat d'un envoi : `gone` si le jeton n'est plus valide (appareil à retirer). */
export type SendResult = 'sent' | 'gone' | 'failed' | 'disabled';

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

const TOKEN_TTL_MS = 50 * 60_000;

/**
 * Envoie les notifications : Firebase Cloud Messaging (HTTP v1) pour Android,
 * APNs (HTTP/2, clé .p8) pour iOS. Sans configuration, ne fait rien.
 */
@Injectable()
export class PushSender {
  private readonly log = new Logger(PushSender.name);
  private fcmToken: { value: string; until: number } | null = null;
  private apnsToken: { value: string; until: number } | null = null;

  constructor(private readonly config: ConfigService<Env, true>) {}

  send(platform: PushPlatform, token: string, message: PushMessage): Promise<SendResult> {
    return platform === 'android' ? this.sendFcm(token, message) : this.sendApns(token, message);
  }

  // --- Android : FCM HTTP v1 -------------------------------------------------

  private account(): ServiceAccount | null {
    const raw = this.config.get('FCM_SERVICE_ACCOUNT', { infer: true });
    if (!raw) return null;
    return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')) as ServiceAccount;
  }

  private async fcmAccessToken(sa: ServiceAccount): Promise<string> {
    if (this.fcmToken && this.fcmToken.until > Date.now()) return this.fcmToken.value;
    const key = await importPKCS8(sa.private_key, 'RS256');
    const assertion = await new SignJWT({
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
    })
      .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
      .setIssuer(sa.client_email)
      .setAudience('https://oauth2.googleapis.com/token')
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(key);
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });
    if (!res.ok) throw new Error(`Jeton FCM refusé (${res.status})`);
    const { access_token } = (await res.json()) as { access_token: string };
    this.fcmToken = { value: access_token, until: Date.now() + TOKEN_TTL_MS };
    return access_token;
  }

  private async sendFcm(token: string, m: PushMessage): Promise<SendResult> {
    const sa = this.account();
    if (!sa) return 'disabled';
    try {
      const res = await fetch(
        `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${await this.fcmAccessToken(sa)}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token,
              notification: { title: m.title, body: m.body },
              data: { route: m.route },
              android: { priority: 'high', notification: { color: '#2F6B4F' } },
            },
          }),
        },
      );
      if (res.ok) return 'sent';
      // 404 UNREGISTERED ou 400 INVALID_ARGUMENT sur le jeton : l'appli a été désinstallée.
      if (res.status === 404 || res.status === 400) return 'gone';
      this.log.warn(`FCM ${res.status}`);
      return 'failed';
    } catch (error) {
      this.log.warn(`FCM : ${(error as Error).message}`);
      return 'failed';
    }
  }

  // --- iOS : APNs -------------------------------------------------------------

  private async apnsJwt(): Promise<string | null> {
    const keyB64 = this.config.get('APNS_KEY', { infer: true });
    const keyId = this.config.get('APNS_KEY_ID', { infer: true });
    const teamId = this.config.get('APNS_TEAM_ID', { infer: true });
    if (!keyB64 || !keyId || !teamId) return null;
    if (this.apnsToken && this.apnsToken.until > Date.now()) return this.apnsToken.value;
    const key = await importPKCS8(Buffer.from(keyB64, 'base64').toString('utf8'), 'ES256');
    const value = await new SignJWT({})
      .setProtectedHeader({ alg: 'ES256', kid: keyId })
      .setIssuer(teamId)
      .setIssuedAt()
      .sign(key);
    this.apnsToken = { value, until: Date.now() + TOKEN_TTL_MS };
    return value;
  }

  private async sendApns(token: string, m: PushMessage): Promise<SendResult> {
    const jwt = await this.apnsJwt();
    if (!jwt) return 'disabled';
    const host = this.config.get('APNS_PRODUCTION', { infer: true })
      ? 'https://api.push.apple.com'
      : 'https://api.sandbox.push.apple.com';
    const body = JSON.stringify({
      aps: { alert: { title: m.title, body: m.body }, sound: 'default' },
      route: m.route,
    });
    return new Promise<SendResult>((resolve) => {
      const client = connect(host);
      client.on('error', (error) => {
        this.log.warn(`APNs : ${error.message}`);
        resolve('failed');
      });
      const req = client.request({
        ':method': 'POST',
        ':path': `/3/device/${token}`,
        authorization: `bearer ${jwt}`,
        'apns-topic': this.config.get('APNS_BUNDLE_ID', { infer: true }),
        'apns-push-type': 'alert',
        'content-type': 'application/json',
      });
      let status = 0;
      req.on('response', (headers) => {
        status = Number(headers[':status']);
      });
      req.on('end', () => {
        client.close();
        if (status === 200) resolve('sent');
        else if (status === 410 || status === 400) resolve('gone');
        else resolve('failed');
      });
      req.on('error', () => {
        client.close();
        resolve('failed');
      });
      req.resume();
      req.end(body);
    });
  }
}
