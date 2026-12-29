import { MigrationInterface, QueryRunner } from "typeorm";

export class CustomerPrivacyNullable1798521631022 implements MigrationInterface {
    name = 'CustomerPrivacyNullable1798521631022'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`customer\` CHANGE \`privacyAgreedOn\` \`privacyAgreedOn\` varchar(30) NULL COMMENT '개인정보 수집 동의 시각 (첫 로그인 직후엔 비어 있다)'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`customer\` CHANGE \`privacyAgreedOn\` \`privacyAgreedOn\` varchar(30) NOT NULL COMMENT '개인정보 수집 동의 시각'`);
    }

}
