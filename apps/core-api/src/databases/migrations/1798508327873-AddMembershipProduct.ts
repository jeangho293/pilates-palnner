import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMembershipProduct1798508327873 implements MigrationInterface {
  name = 'AddMembershipProduct1798508327873';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`membership_product\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL COMMENT '상품명 (예: 그룹 10회 / 3개월)', \`classType\` enum ('group', 'private') NOT NULL COMMENT '이 수업 종류에만 쓸 수 있다', \`totalCount\` int NOT NULL COMMENT '횟수', \`validDays\` int NOT NULL COMMENT '유효기간(일)', \`price\` int NOT NULL COMMENT '가격(원)', \`status\` enum ('on_sale', 'stopped') NOT NULL DEFAULT 'on_sale', PRIMARY KEY (\`id\`)) ENGINE=InnoDB`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`membership_product\``);
  }
}
