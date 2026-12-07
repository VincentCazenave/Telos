import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';

export interface TestContext {
  app: INestApplication;
  mongo: MongoMemoryServer;
  http: () => ReturnType<typeof request>;
  close: () => Promise<void>;
}

/** Démarre l'API complète sur une base MongoDB en mémoire. */
export async function createTestApp(): Promise<TestContext> {
  const mongo = await MongoMemoryServer.create();
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = mongo.getUri('telos-test');
  process.env.JWT_ACCESS_SECRET = 'secret-de-test-suffisamment-long-0123456789';
  process.env.AUTH_RATE_LIMIT = '1000';
  process.env.PUSH_CRON_SECRET = 'secret-cron-de-test';

  // Import après la configuration de l'environnement : ConfigModule lit process.env au chargement.
  const { AppModule } = await import('../src/app.module.js');
  const { setupApp } = await import('../src/app.setup.js');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = setupApp(moduleRef.createNestApplication());
  await app.init();

  return {
    app,
    mongo,
    http: () => request(app.getHttpServer()),
    close: async () => {
      await app.close();
      await mongoose.disconnect();
      await mongo.stop();
    },
  };
}

export interface Account {
  id: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

let counter = 0;

/** Crée un compte et renvoie ses jetons. */
export async function signUp(
  ctx: TestContext,
  extra: Record<string, unknown> = {},
): Promise<Account> {
  counter += 1;
  const email = `user${counter}-${Date.now()}@exemple.fr`;
  const res = await ctx
    .http()
    .post('/auth/register')
    .send({ email, password: 'motdepasse', ...extra })
    .expect(201);
  const body = res.body as { accessToken: string; refreshToken: string; user: { id: string } };
  return {
    id: body.user.id,
    email,
    accessToken: body.accessToken,
    refreshToken: body.refreshToken,
  };
}
