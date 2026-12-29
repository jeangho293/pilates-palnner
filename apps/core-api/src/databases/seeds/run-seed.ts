import dataSource from '../typeorm/data-source';
import { seedDemo } from './seed-demo';

/**
 * `pnpm --filter core-api seed` — 마이그레이션을 적용한 DB에 데모 데이터를 넣는다.
 */
(async () => {
  await dataSource.initialize();

  try {
    const pending = await dataSource.showMigrations();

    if (pending) {
      throw new Error(
        '적용하지 않은 마이그레이션이 있습니다. 먼저 `pnpm --filter core-api migration:run`을 실행하세요.'
      );
    }

    const { database } = dataSource.options as { database?: string };
    const result = await seedDemo(dataSource);

    console.log(
      `✅ ${database}: 직원 ${result.staffs}명, 강사 프로필 ${result.instructors}개, 고객 ${result.customers}명, ` +
        `회원권 상품 ${result.mvp2.products}개, 수업 일정 ${result.mvp2.sessions}개, 상담 ${result.mvp2.consultations}건, 회원 ${result.mvp2.members}명을 새로 넣었습니다. (이미 있던 데이터는 그대로)`
    );
  } finally {
    await dataSource.destroy();
  }
})().catch((error: unknown) => {
  console.error(`❌ 시드 실패: ${error instanceof Error ? error.message : JSON.stringify(error)}`);
  process.exit(1);
});
