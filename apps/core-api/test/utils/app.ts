import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { loadTestEnv } from './test-env';

loadTestEnv();

import { AppModule } from '../../src/app.module';
import { requesterValidatorPipe } from '../../src/libs/pipes';
import { seedDemo } from '../../src/databases/seeds/seed-demo';

export interface TestContext {
  app: INestApplication;
  dataSource: DataSource;
  http: () => ReturnType<typeof request>;
}

/**
 * main.ts와 같은 전역 파이프로 앱을 띄운다 (실제 포트는 열지 않는다).
 */
export async function createTestApp(): Promise<TestContext> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });

  app.useGlobalPipes(requesterValidatorPipe);
  await app.init();

  const dataSource = app.get(DataSource);
  await dataSource.runMigrations();

  return { app, dataSource, http: () => request(app.getHttpServer()) };
}

/**
 * 테스트 DB의 데이터를 비우고 데모 데이터(기본: MVP1 직원·강사·고객만)를 다시 넣는다. 각 테스트 파일의 beforeAll에서 부른다.
 */
export async function resetData(dataSource: DataSource, options: { mvp2?: boolean } = {}) {
  await dataSource.transaction(async (manager) => {
    await manager.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const { tableName } of dataSource.entityMetadatas) {
      await manager.query(`TRUNCATE TABLE \`${tableName}\``);
    }
    await manager.query('SET FOREIGN_KEY_CHECKS = 1');
  });

  await seedDemo(dataSource, { mvp2: options.mvp2 ?? false });
}

export const DEMO = {
  admin: { email: 'admin@pilates.dev', password: 'admin1234!' },
  instructor: { email: 'sujin@pilates.dev', password: 'sujin1234!' },
  ready: { email: 'haneul@pilates.dev', password: 'haneul1234!' },
  exited: { email: 'minji@pilates.dev', password: 'minji1234!' },
  otherInstructor: { email: 'yuna@pilates.dev', password: 'pilates1234!' },
} as const;

export async function login(ctx: TestContext, account: { email: string; password: string }) {
  const res = await ctx.http().post('/admins/auth/login').send(account).expect(201);

  return res.body.data.accessToken as string;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
