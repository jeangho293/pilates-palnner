import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 강사 프로필의 staffId가 실제 직원을 가리키도록 외래 키를 건다 (강사 1명 = 직원 1명, staffId는 이미 유일).
 */
export class AddInstructorStaffForeignKey1798505831290 implements MigrationInterface {
  name = 'AddInstructorStaffForeignKey1798505831290';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`instructor\` ADD CONSTRAINT \`FK_762680c752b5862ee4d4e46ebd2\` FOREIGN KEY (\`staffId\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE CASCADE`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`instructor\` DROP FOREIGN KEY \`FK_762680c752b5862ee4d4e46ebd2\``);
  }
}
