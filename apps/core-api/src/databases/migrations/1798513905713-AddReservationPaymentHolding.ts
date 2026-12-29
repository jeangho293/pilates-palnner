import { MigrationInterface, QueryRunner } from "typeorm";

export class AddReservationPaymentHolding1798513905713 implements MigrationInterface {
    name = 'AddReservationPaymentHolding1798513905713'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`membership_holding\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`membershipId\` int NOT NULL, \`startedOn\` varchar(30) NOT NULL COMMENT '홀딩 시작일 (YYYY-MM-DD)', \`endedOn\` varchar(30) NOT NULL COMMENT '홀딩 종료일 (YYYY-MM-DD, 포함)', \`days\` int NOT NULL COMMENT '홀딩 일수 (만료일을 이만큼 늦춘다)', \`status\` enum ('holding', 'released', 'ended') NOT NULL DEFAULT 'holding', \`reason\` varchar(200) NULL COMMENT '홀딩 사유', \`createdById\` int NOT NULL COMMENT '홀딩한 직원', \`releasedOn\` varchar(30) NULL COMMENT '조기 해제일 (YYYY-MM-DD)', \`releasedById\` int NULL COMMENT '해제한 직원', INDEX \`IDX_ca1e1a8d229c7a2cb5a6543fdb\` (\`membershipId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`center_setting\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`cancelDeadlineHours\` int NOT NULL COMMENT '수업 시작 몇 시간 전까지 취소해야 횟수가 돌아오는지' DEFAULT '3', \`updatedById\` int NULL COMMENT '마지막으로 바꾼 직원', PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`reservation\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`classSessionId\` int NOT NULL, \`memberId\` int NOT NULL, \`membershipId\` int NOT NULL COMMENT '차감한 회원권', \`status\` enum ('reserved', 'canceled', 'attended', 'absent') NOT NULL DEFAULT 'reserved', \`reservedById\` int NULL COMMENT '대리 예약한 직원 (고객 웹 예약이면 비어 있음)', \`checkedInOn\` varchar(30) NULL COMMENT 'QR 체크인 시각', \`canceledOn\` varchar(30) NULL COMMENT '취소 시각', \`canceledById\` int NULL COMMENT '취소한 직원 (회원 본인 취소면 비어 있음)', \`cancelReason\` enum ('member', 'staff', 'session_canceled', 'refunded') NULL, \`countRestored\` tinyint NOT NULL COMMENT '취소 시 회원권 횟수를 돌려줬는지' DEFAULT 0, INDEX \`IDX_7628e3abef0beb2a28665e8e75\` (\`membershipId\`), INDEX \`IDX_ac1732818e2540ddcc9045e7fa\` (\`memberId\`), INDEX \`IDX_5eb24e1885b70c511f283dfd46\` (\`classSessionId\`, \`status\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`attendance_correction\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`reservationId\` int NOT NULL, \`fromStatus\` enum ('reserved', 'canceled', 'attended', 'absent') NOT NULL, \`toStatus\` enum ('reserved', 'canceled', 'attended', 'absent') NOT NULL, \`correctedById\` int NOT NULL COMMENT '보정한 직원', \`reason\` varchar(200) NULL COMMENT '보정 메모', INDEX \`IDX_f2100045d0994a8d73c203456f\` (\`reservationId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`payment\` (\`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`createdBy\` varchar(60) NULL COMMENT '생성 txId', \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`updatedBy\` varchar(60) NULL COMMENT '수정 txId', \`id\` int NOT NULL AUTO_INCREMENT, \`memberId\` int NOT NULL, \`productId\` int NOT NULL, \`membershipId\` int NULL COMMENT '결제 완료로 생긴 회원권', \`method\` enum ('toss', 'onsite') NOT NULL, \`status\` enum ('pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'pending', \`amount\` int NOT NULL COMMENT '결제 금액(원)', \`orderId\` varchar(64) NOT NULL COMMENT '주문 번호', \`paymentKey\` varchar(200) NULL COMMENT '토스 결제 키', \`paidOn\` varchar(30) NULL COMMENT '결제 완료 시각', \`failureReason\` varchar(200) NULL, \`refundedAmount\` int NULL COMMENT '환불 금액 = 결제 금액 × 잔여/전체 (원 단위 내림)', \`refundedOn\` varchar(30) NULL COMMENT '환불 시각', \`refundedById\` int NULL COMMENT '환불 처리 직원', \`refundReason\` varchar(200) NULL, \`recordedById\` int NULL COMMENT '현장 결제를 기록한 직원', INDEX \`IDX_f0a861546f26e42bfea16cc5ff\` (\`membershipId\`), INDEX \`IDX_89ce346f102c90b97ee97a94d7\` (\`memberId\`), UNIQUE INDEX \`IDX_d09d285fe1645cd2f0db811e29\` (\`orderId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`membership\` ADD \`refundedOn\` varchar(30) NULL COMMENT '환불로 정리된 시각 (YYYY-MM-DD HH:mm:ss)'`);
        await queryRunner.query(`ALTER TABLE \`membership\` CHANGE \`status\` \`status\` enum ('active', 'holding', 'expired', 'exhausted', 'refunded') NOT NULL DEFAULT 'active'`);
        await queryRunner.query(`ALTER TABLE \`membership_holding\` ADD CONSTRAINT \`FK_ca1e1a8d229c7a2cb5a6543fdb8\` FOREIGN KEY (\`membershipId\`) REFERENCES \`membership\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`membership_holding\` ADD CONSTRAINT \`FK_d6b812c4a7690a489070b52a0b0\` FOREIGN KEY (\`createdById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`membership_holding\` ADD CONSTRAINT \`FK_33477d4d4396b1eabb4e6e3887d\` FOREIGN KEY (\`releasedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`center_setting\` ADD CONSTRAINT \`FK_6d94885147417fa1531e680f24e\` FOREIGN KEY (\`updatedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`reservation\` ADD CONSTRAINT \`FK_cbde0d4e016dbc87a2cf6c7b763\` FOREIGN KEY (\`classSessionId\`) REFERENCES \`class_session\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`reservation\` ADD CONSTRAINT \`FK_ac1732818e2540ddcc9045e7fa6\` FOREIGN KEY (\`memberId\`) REFERENCES \`member\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`reservation\` ADD CONSTRAINT \`FK_7628e3abef0beb2a28665e8e751\` FOREIGN KEY (\`membershipId\`) REFERENCES \`membership\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`reservation\` ADD CONSTRAINT \`FK_8f10bb5558636263e04c9511c28\` FOREIGN KEY (\`reservedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`reservation\` ADD CONSTRAINT \`FK_33e1021af2e830b1da0eb9da3d3\` FOREIGN KEY (\`canceledById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`attendance_correction\` ADD CONSTRAINT \`FK_f2100045d0994a8d73c203456fa\` FOREIGN KEY (\`reservationId\`) REFERENCES \`reservation\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`attendance_correction\` ADD CONSTRAINT \`FK_95e44e845c7b35fa922950a39cf\` FOREIGN KEY (\`correctedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`payment\` ADD CONSTRAINT \`FK_89ce346f102c90b97ee97a94d75\` FOREIGN KEY (\`memberId\`) REFERENCES \`member\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`payment\` ADD CONSTRAINT \`FK_f921b37b5533ad3ef0440366dab\` FOREIGN KEY (\`productId\`) REFERENCES \`membership_product\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`payment\` ADD CONSTRAINT \`FK_f0a861546f26e42bfea16cc5ff3\` FOREIGN KEY (\`membershipId\`) REFERENCES \`membership\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`payment\` ADD CONSTRAINT \`FK_ba31e56a143dc2dc2851fdb458a\` FOREIGN KEY (\`refundedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`payment\` ADD CONSTRAINT \`FK_3f13c738eff604a85700746ec7d\` FOREIGN KEY (\`recordedById\`) REFERENCES \`staff\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`payment\` DROP FOREIGN KEY \`FK_3f13c738eff604a85700746ec7d\``);
        await queryRunner.query(`ALTER TABLE \`payment\` DROP FOREIGN KEY \`FK_ba31e56a143dc2dc2851fdb458a\``);
        await queryRunner.query(`ALTER TABLE \`payment\` DROP FOREIGN KEY \`FK_f0a861546f26e42bfea16cc5ff3\``);
        await queryRunner.query(`ALTER TABLE \`payment\` DROP FOREIGN KEY \`FK_f921b37b5533ad3ef0440366dab\``);
        await queryRunner.query(`ALTER TABLE \`payment\` DROP FOREIGN KEY \`FK_89ce346f102c90b97ee97a94d75\``);
        await queryRunner.query(`ALTER TABLE \`attendance_correction\` DROP FOREIGN KEY \`FK_95e44e845c7b35fa922950a39cf\``);
        await queryRunner.query(`ALTER TABLE \`attendance_correction\` DROP FOREIGN KEY \`FK_f2100045d0994a8d73c203456fa\``);
        await queryRunner.query(`ALTER TABLE \`reservation\` DROP FOREIGN KEY \`FK_33e1021af2e830b1da0eb9da3d3\``);
        await queryRunner.query(`ALTER TABLE \`reservation\` DROP FOREIGN KEY \`FK_8f10bb5558636263e04c9511c28\``);
        await queryRunner.query(`ALTER TABLE \`reservation\` DROP FOREIGN KEY \`FK_7628e3abef0beb2a28665e8e751\``);
        await queryRunner.query(`ALTER TABLE \`reservation\` DROP FOREIGN KEY \`FK_ac1732818e2540ddcc9045e7fa6\``);
        await queryRunner.query(`ALTER TABLE \`reservation\` DROP FOREIGN KEY \`FK_cbde0d4e016dbc87a2cf6c7b763\``);
        await queryRunner.query(`ALTER TABLE \`center_setting\` DROP FOREIGN KEY \`FK_6d94885147417fa1531e680f24e\``);
        await queryRunner.query(`ALTER TABLE \`membership_holding\` DROP FOREIGN KEY \`FK_33477d4d4396b1eabb4e6e3887d\``);
        await queryRunner.query(`ALTER TABLE \`membership_holding\` DROP FOREIGN KEY \`FK_d6b812c4a7690a489070b52a0b0\``);
        await queryRunner.query(`ALTER TABLE \`membership_holding\` DROP FOREIGN KEY \`FK_ca1e1a8d229c7a2cb5a6543fdb8\``);
        await queryRunner.query(`ALTER TABLE \`membership\` CHANGE \`status\` \`status\` enum ('active', 'holding', 'expired', 'exhausted') NOT NULL DEFAULT 'active'`);
        await queryRunner.query(`ALTER TABLE \`membership\` DROP COLUMN \`refundedOn\``);
        await queryRunner.query(`DROP INDEX \`IDX_d09d285fe1645cd2f0db811e29\` ON \`payment\``);
        await queryRunner.query(`DROP INDEX \`IDX_89ce346f102c90b97ee97a94d7\` ON \`payment\``);
        await queryRunner.query(`DROP INDEX \`IDX_f0a861546f26e42bfea16cc5ff\` ON \`payment\``);
        await queryRunner.query(`DROP TABLE \`payment\``);
        await queryRunner.query(`DROP INDEX \`IDX_f2100045d0994a8d73c203456f\` ON \`attendance_correction\``);
        await queryRunner.query(`DROP TABLE \`attendance_correction\``);
        await queryRunner.query(`DROP INDEX \`IDX_5eb24e1885b70c511f283dfd46\` ON \`reservation\``);
        await queryRunner.query(`DROP INDEX \`IDX_ac1732818e2540ddcc9045e7fa\` ON \`reservation\``);
        await queryRunner.query(`DROP INDEX \`IDX_7628e3abef0beb2a28665e8e75\` ON \`reservation\``);
        await queryRunner.query(`DROP TABLE \`reservation\``);
        await queryRunner.query(`DROP TABLE \`center_setting\``);
        await queryRunner.query(`DROP INDEX \`IDX_ca1e1a8d229c7a2cb5a6543fdb\` ON \`membership_holding\``);
        await queryRunner.query(`DROP TABLE \`membership_holding\``);
    }

}
