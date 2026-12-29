import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddConsultationAndMembership1798509212195 implements MigrationInterface {
  name = 'AddConsultationAndMembership1798509212195';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`membership\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`memberId\` int NOT NULL, \`productId\` int NOT NULL, \`productName\` varchar(255) NOT NULL COMMENT '등록 시점 상품명', \`classType\` enum ('group', 'private') NOT NULL COMMENT '등록 시점 상품 수업 종류', \`totalCount\` int NOT NULL COMMENT '등록 시점 상품 횟수', \`remainingCount\` int NOT NULL COMMENT '잔여 횟수 (0 이상)', \`startedOn\` varchar(30) NOT NULL COMMENT '시작일 (YYYY-MM-DD)', \`expiredOn\` varchar(30) NOT NULL COMMENT '만료일 (YYYY-MM-DD, 이 날까지 사용 가능)', \`status\` enum ('active', 'holding', 'expired', 'exhausted') NOT NULL DEFAULT 'active', \`paidAmount\` int NOT NULL COMMENT '결제 금액(원)', \`paymentMethod\` enum ('onsite', 'toss') NOT NULL DEFAULT 'onsite', \`issuedById\` int NULL COMMENT '등록 처리 직원', INDEX \`IDX_3b4b41597707b13086e7172742\` (\`memberId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`membership_adjustment\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`membershipId\` int NOT NULL, \`delta\` int NOT NULL COMMENT '증감 횟수', \`beforeCount\` int NOT NULL, \`afterCount\` int NOT NULL, \`reason\` varchar(200) NOT NULL COMMENT '조정 사유', \`adjustedById\` int NOT NULL, INDEX \`IDX_f7b6933e59da154aa0cba8b540\` (\`membershipId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`consultation\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`customerId\` int NULL COMMENT '고객 웹 신청이면 고객 ID', \`channel\` enum ('web', 'phone') NOT NULL COMMENT '접수 경로', \`name\` varchar(255) NOT NULL, \`phoneNumber\` varchar(20) NOT NULL, \`desiredClassType\` enum ('group', 'private', 'undecided') NOT NULL COMMENT '희망 수업 종류', \`desiredTimeSlot\` varchar(100) NULL COMMENT '희망 시간대', \`leadSource\` enum ('search', 'instagram', 'blog', 'referral', 'walk_in', 'other') NOT NULL COMMENT '유입경로', \`inquiry\` text NULL COMMENT '문의 내용', \`stage\` enum ('applied', 'contacted', 'trial_scheduled', 'trial_done', 'enrolled', 'dropped') NOT NULL DEFAULT 'applied', \`stageChangedOn\` varchar(30) NOT NULL COMMENT '현재 단계로 바뀐 시각 (체류 시간 계산용)', \`assigneeId\` int NULL COMMENT '담당 직원', \`trialSessionId\` int NULL COMMENT '배정된 체험 수업 일정', \`dropReason\` varchar(200) NULL COMMENT '이탈 사유', \`memberId\` int NULL COMMENT '등록 완료 시 만든 회원', INDEX \`IDX_609547690e485daf8e9c6fa5a3\` (\`stage\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`consultation_note\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`consultationId\` int NOT NULL, \`authorId\` int NOT NULL COMMENT '작성 직원', \`content\` text NOT NULL, INDEX \`IDX_ee07ce64ed1dfb50e0834a6833\` (\`consultationId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `CREATE TABLE \`consultation_stage_history\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`consultationId\` int NOT NULL, \`fromStage\` enum ('applied', 'contacted', 'trial_scheduled', 'trial_done', 'enrolled', 'dropped') NULL COMMENT '이전 단계 (최초 접수면 비어 있음)', \`toStage\` enum ('applied', 'contacted', 'trial_scheduled', 'trial_done', 'enrolled', 'dropped') NOT NULL, \`changedById\` int NULL COMMENT '변경 직원 (고객 웹 접수면 비어 있음)', \`reason\` varchar(200) NULL COMMENT '이탈 사유 등', INDEX \`IDX_70691100aff12218d6f0a4ba2e\` (\`consultationId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
    await queryRunner.query(
      `ALTER TABLE \`member\` CHANGE \`customerId\` \`customerId\` int NULL COMMENT '고객 ID (고객 웹 계정이 없으면 비어 있음)'`
    );
    await queryRunner.query(
      `ALTER TABLE \`member\` CHANGE \`sourceConsultationId\` \`sourceConsultationId\` int NULL COMMENT '등록으로 이어진 상담 신청'`
    );
    await queryRunner.query(
      `ALTER TABLE \`membership\` ADD CONSTRAINT \`FK_3b4b41597707b13086e71727422\` FOREIGN KEY (\`memberId\`) REFERENCES \`member\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`membership\` ADD CONSTRAINT \`FK_1641f07db26756b3b86b2622273\` FOREIGN KEY (\`productId\`) REFERENCES \`membership_product\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`membership\` ADD CONSTRAINT \`FK_0a719a9bb7b87a5c80c1dbe325a\` FOREIGN KEY (\`issuedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`membership_adjustment\` ADD CONSTRAINT \`FK_f7b6933e59da154aa0cba8b5408\` FOREIGN KEY (\`membershipId\`) REFERENCES \`membership\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`membership_adjustment\` ADD CONSTRAINT \`FK_982ad1fa3a1afe1a191cf470bdb\` FOREIGN KEY (\`adjustedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation\` ADD CONSTRAINT \`FK_d7bc975141219f3d69296b42f10\` FOREIGN KEY (\`customerId\`) REFERENCES \`customer\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation\` ADD CONSTRAINT \`FK_97d72d29255c5c928d16e5bafb0\` FOREIGN KEY (\`assigneeId\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation\` ADD CONSTRAINT \`FK_fdc62d3672afc1f95eb63458db3\` FOREIGN KEY (\`trialSessionId\`) REFERENCES \`class_session\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation\` ADD CONSTRAINT \`FK_33a0402e31f3c1b9f58c9bbe120\` FOREIGN KEY (\`memberId\`) REFERENCES \`member\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_note\` ADD CONSTRAINT \`FK_ee07ce64ed1dfb50e0834a6833b\` FOREIGN KEY (\`consultationId\`) REFERENCES \`consultation\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_note\` ADD CONSTRAINT \`FK_0357bf4dbdb8362b442a773dbab\` FOREIGN KEY (\`authorId\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_stage_history\` ADD CONSTRAINT \`FK_70691100aff12218d6f0a4ba2e8\` FOREIGN KEY (\`consultationId\`) REFERENCES \`consultation\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_stage_history\` ADD CONSTRAINT \`FK_b9d4a07233644c9b0495eeeee46\` FOREIGN KEY (\`changedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`consultation_stage_history\` DROP FOREIGN KEY \`FK_b9d4a07233644c9b0495eeeee46\``
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_stage_history\` DROP FOREIGN KEY \`FK_70691100aff12218d6f0a4ba2e8\``
    );
    await queryRunner.query(`ALTER TABLE \`consultation_note\` DROP FOREIGN KEY \`FK_0357bf4dbdb8362b442a773dbab\``);
    await queryRunner.query(`ALTER TABLE \`consultation_note\` DROP FOREIGN KEY \`FK_ee07ce64ed1dfb50e0834a6833b\``);
    await queryRunner.query(`ALTER TABLE \`consultation\` DROP FOREIGN KEY \`FK_33a0402e31f3c1b9f58c9bbe120\``);
    await queryRunner.query(`ALTER TABLE \`consultation\` DROP FOREIGN KEY \`FK_fdc62d3672afc1f95eb63458db3\``);
    await queryRunner.query(`ALTER TABLE \`consultation\` DROP FOREIGN KEY \`FK_97d72d29255c5c928d16e5bafb0\``);
    await queryRunner.query(`ALTER TABLE \`consultation\` DROP FOREIGN KEY \`FK_d7bc975141219f3d69296b42f10\``);
    await queryRunner.query(
      `ALTER TABLE \`membership_adjustment\` DROP FOREIGN KEY \`FK_982ad1fa3a1afe1a191cf470bdb\``
    );
    await queryRunner.query(
      `ALTER TABLE \`membership_adjustment\` DROP FOREIGN KEY \`FK_f7b6933e59da154aa0cba8b5408\``
    );
    await queryRunner.query(`ALTER TABLE \`membership\` DROP FOREIGN KEY \`FK_0a719a9bb7b87a5c80c1dbe325a\``);
    await queryRunner.query(`ALTER TABLE \`membership\` DROP FOREIGN KEY \`FK_1641f07db26756b3b86b2622273\``);
    await queryRunner.query(`ALTER TABLE \`membership\` DROP FOREIGN KEY \`FK_3b4b41597707b13086e71727422\``);
    await queryRunner.query(
      `ALTER TABLE \`member\` CHANGE \`sourceConsultationId\` \`sourceConsultationId\` int NOT NULL COMMENT '등록으로 이어진 상담 신청'`
    );
    await queryRunner.query(
      `ALTER TABLE \`member\` CHANGE \`customerId\` \`customerId\` int NOT NULL COMMENT '고객 ID'`
    );
    await queryRunner.query(`DROP INDEX \`IDX_70691100aff12218d6f0a4ba2e\` ON \`consultation_stage_history\``);
    await queryRunner.query(`DROP TABLE \`consultation_stage_history\``);
    await queryRunner.query(`DROP INDEX \`IDX_ee07ce64ed1dfb50e0834a6833\` ON \`consultation_note\``);
    await queryRunner.query(`DROP TABLE \`consultation_note\``);
    await queryRunner.query(`DROP INDEX \`IDX_609547690e485daf8e9c6fa5a3\` ON \`consultation\``);
    await queryRunner.query(`DROP TABLE \`consultation\``);
    await queryRunner.query(`DROP INDEX \`IDX_f7b6933e59da154aa0cba8b540\` ON \`membership_adjustment\``);
    await queryRunner.query(`DROP TABLE \`membership_adjustment\``);
    await queryRunner.query(`DROP INDEX \`IDX_3b4b41597707b13086e7172742\` ON \`membership\``);
    await queryRunner.query(`DROP TABLE \`membership\``);
  }
}
