import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 기준(baseline) 스키마: 직원·강사·고객·회원 테이블.
 * synchronize로 이미 만들어진 DB는 이 마이그레이션을 실행된 것으로 기록만 한다 (README 참고).
 */
export class Init1798505831289 implements MigrationInterface {
  name = 'Init1798505831289';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`customer\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`kakaoId\` varchar(255) NOT NULL COMMENT '카카오 고유 ID(식별자)', \`name\` varchar(255) NOT NULL, \`phoneNumber\` varchar(20) NULL COMMENT '휴대폰 번호 (본인 및 관리자만 열람 가능, 미입력 가능)', \`privacyAgreedOn\` varchar(30) NOT NULL COMMENT '개인정보 수집 동의 시각', UNIQUE INDEX \`IDX_2564399f09beabe0fb2a5c603b\` (\`kakaoId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`staff\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`email\` varchar(255) NOT NULL COMMENT '로그인 아이디', \`password\` varchar(255) NOT NULL COMMENT '비밀번호', \`name\` varchar(255) NOT NULL, \`role\` enum ('admin', 'instructor') NOT NULL, \`status\` enum ('ready', 'active', 'exited') NOT NULL, \`lastLoginOn\` varchar(30) NULL COMMENT '마지막 로그인 일시 (YYYY-MM-DD HH:mm:ss)', \`exitedOn\` varchar(30) NULL COMMENT '탈퇴 일시 (YYYY-MM-DD HH:mm:ss)', UNIQUE INDEX \`IDX_902985a964245652d5e3a0f5f6\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`instructor\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`staffId\` int NOT NULL COMMENT '강사의 직원 ID', \`name\` varchar(255) NOT NULL COMMENT '웹사이트에서 보여지는 강사 이름', \`profileImageUrl\` varchar(255) NULL COMMENT '강사 프로필 사진 URL', \`career\` text NOT NULL COMMENT '경력', \`specialties\` text NOT NULL COMMENT '전문 분야 (예: 재활, 체형 교정)', \`introduction\` text NOT NULL COMMENT '강사 소개 및 자기 소개', \`isPublic\` tinyint NOT NULL COMMENT '공개 여부', UNIQUE INDEX \`IDX_762680c752b5862ee4d4e46ebd\` (\`staffId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`member\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`customerId\` int NOT NULL COMMENT '고객 ID', \`name\` varchar(255) NOT NULL, \`phoneNumber\` varchar(255) NOT NULL, \`memo\` text NULL COMMENT '직원용 메모 (부상 이력 등)', \`sourceConsultationId\` int NOT NULL COMMENT '등록으로 이어진 상담 신청', \`registeredOn\` varchar(30) NOT NULL COMMENT '최초 등록일 (YYYY-MM-DD)', UNIQUE INDEX \`IDX_6030db45c3f61979aa9a00d0ae\` (\`customerId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX \`IDX_6030db45c3f61979aa9a00d0ae\` ON \`member\``);
    await queryRunner.query(`DROP TABLE \`member\``);
    await queryRunner.query(`DROP INDEX \`IDX_762680c752b5862ee4d4e46ebd\` ON \`instructor\``);
    await queryRunner.query(`DROP TABLE \`instructor\``);
    await queryRunner.query(`DROP INDEX \`IDX_902985a964245652d5e3a0f5f6\` ON \`staff\``);
    await queryRunner.query(`DROP TABLE \`staff\``);
    await queryRunner.query(`DROP INDEX \`IDX_2564399f09beabe0fb2a5c603b\` ON \`customer\``);
    await queryRunner.query(`DROP TABLE \`customer\``);
  }
}
