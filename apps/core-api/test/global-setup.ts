import { createConnection } from 'mysql2/promise';
import { loadTestEnv } from './utils/test-env';

/**
 * 테스트 시작 전에 테스트 DB를 새로 만든다. 테이블은 각 테스트 파일이 앱을 띄울 때 마이그레이션으로 만든다
 * (빈 DB에서 마이그레이션만으로 테이블이 생기는지도 함께 확인된다).
 */
export default async function globalSetup() {
  const database = loadTestEnv();

  const connection = await createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USERNAME,
    password: process.env.MYSQL_PASSWORD,
    port: 3306,
  });

  try {
    await connection.query(`DROP DATABASE IF EXISTS \`${database}\``);
    await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } finally {
    await connection.end();
  }
}
