import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddClassSession1798508664211 implements MigrationInterface {
  name = 'AddClassSession1798508664211';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`class_session\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`classType\` enum ('group', 'private') NOT NULL COMMENT '수업 종류', \`title\` varchar(255) NOT NULL COMMENT '수업명', \`instructorId\` int NOT NULL COMMENT '배정 강사 (강사 프로필 id)', \`startedOn\` varchar(30) NOT NULL COMMENT '시작 일시 (YYYY-MM-DD HH:mm:ss, KST)', \`endedOn\` varchar(30) NOT NULL COMMENT '종료 일시 (YYYY-MM-DD HH:mm:ss, KST)', \`capacity\` int NOT NULL COMMENT '정원 (개인 수업은 1)', \`status\` enum ('scheduled', 'canceled', 'finished') NOT NULL DEFAULT 'scheduled', \`recurrenceGroupId\` varchar(36) NULL COMMENT '매주 반복 생성으로 함께 만든 묶음 키', \`canceledReason\` varchar(200) NULL COMMENT '취소 사유', \`createdById\` int NOT NULL COMMENT '만든 직원', INDEX \`IDX_d35a591fb82912a36dec58b7d5\` (\`startedOn\`), INDEX \`IDX_5357db0d9aa17766bc01e65b54\` (\`instructorId\`, \`startedOn\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `ALTER TABLE \`class_session\` ADD CONSTRAINT \`FK_c59e7d3223f7de54dab2a370cf7\` FOREIGN KEY (\`instructorId\`) REFERENCES \`instructor\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`class_session\` ADD CONSTRAINT \`FK_e4991e2eb495cb5428715a996c7\` FOREIGN KEY (\`createdById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`class_session\` DROP FOREIGN KEY \`FK_e4991e2eb495cb5428715a996c7\``);
    await queryRunner.query(`ALTER TABLE \`class_session\` DROP FOREIGN KEY \`FK_c59e7d3223f7de54dab2a370cf7\``);
    await queryRunner.query(`DROP INDEX \`IDX_5357db0d9aa17766bc01e65b54\` ON \`class_session\``);
    await queryRunner.query(`DROP INDEX \`IDX_d35a591fb82912a36dec58b7d5\` ON \`class_session\``);
    await queryRunner.query(`DROP TABLE \`class_session\``);
  }
}
