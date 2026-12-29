import { DddBaseAggregate } from '@libs/ddd';
import { ClassType } from '@libs/enums';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { MembershipProductAlreadyOnSaleException, MembershipProductAlreadyStoppedException } from './exception';

export enum MembershipProductStatus {
  ON_SALE = 'on_sale',
  STOPPED = 'stopped',
}

type Ctor = {
  name: string;
  classType: ClassType;
  totalCount: number;
  validDays: number;
  price: number;
};

/**
 * 회원권 상품 — 센터가 판매하는 상품. 등록할 때 이 조건을 회원권에 복사하므로,
 * 상품을 바꾸거나 판매 중지해도 이미 등록한 회원권에는 영향이 없다.
 */
@Entity()
export class MembershipProduct extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ comment: '상품명 (예: 그룹 10회 / 3개월)' })
  name: string;

  @Column({ type: 'enum', enum: ClassType, comment: '이 수업 종류에만 쓸 수 있다' })
  classType: ClassType;

  @Column({ type: 'int', comment: '횟수' })
  totalCount: number;

  @Column({ type: 'int', comment: '유효기간(일)' })
  validDays: number;

  @Column({ type: 'int', comment: '가격(원)' })
  price: number;

  @Column({ type: 'enum', enum: MembershipProductStatus, default: MembershipProductStatus.ON_SALE })
  status: MembershipProductStatus;

  private constructor(args: Ctor) {
    super();

    if (args) {
      Object.assign(this, args);
      this.status = MembershipProductStatus.ON_SALE;
    }
  }

  static of(args: Ctor) {
    return new MembershipProduct(args);
  }

  isOnSale() {
    return this.status === MembershipProductStatus.ON_SALE;
  }

  stopSale() {
    if (!this.isOnSale()) {
      throw new MembershipProductAlreadyStoppedException({ id: this.id });
    }

    this.status = MembershipProductStatus.STOPPED;
  }

  resumeSale() {
    if (this.isOnSale()) {
      throw new MembershipProductAlreadyOnSaleException({ id: this.id });
    }

    this.status = MembershipProductStatus.ON_SALE;
  }
}
