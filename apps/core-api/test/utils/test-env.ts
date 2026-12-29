import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * e2e 테스트는 항상 테스트용 DB(.env.test, 이름이 _test로 끝나는 DB)에서만 돈다.
 * 개발 DB를 지우는 사고를 막기 위해 DB 이름을 확인하고, 아니면 바로 멈춘다.
 */
export function loadTestEnv() {
  process.env.NODE_ENV = 'test';

  const envFile = join(__dirname, '../../.env.test');

  if (!existsSync(envFile)) {
    throw new Error(
      'apps/core-api/.env.test 파일이 없습니다. .env.example을 참고해 MYSQL_DATABASE를 *_test로 만드세요.'
    );
  }

  process.loadEnvFile(envFile);

  const database = process.env.MYSQL_DATABASE ?? '';

  if (!database.endsWith('_test')) {
    throw new Error(`테스트는 이름이 _test로 끝나는 DB에서만 실행합니다. 현재 MYSQL_DATABASE=${database}`);
  }

  return database;
}
