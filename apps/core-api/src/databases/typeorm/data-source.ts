import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import configuration from '../../configs/configuration';
import entities from './entities';

/**
 * TypeORM CLI(마이그레이션 생성·실행)와 시드 스크립트가 쓰는 DataSource.
 * 앱과 같은 규칙으로 `.env.${NODE_ENV ?? 'local'}` 파일을 읽는다.
 */
const envFile = join(process.cwd(), `.env.${process.env.NODE_ENV ?? 'local'}`);

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

export const MIGRATIONS = [join(__dirname, '../migrations/*.{ts,js}')];

export default new DataSource({
  ...configuration(process.env).mysql,
  entities,
  migrations: MIGRATIONS,
  synchronize: false,
});
