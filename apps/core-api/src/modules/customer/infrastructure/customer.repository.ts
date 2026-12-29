import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { Brackets } from 'typeorm';
import { Customer } from '../domain/customer.entity';
import {
  applyPagination,
  checkInValue,
  convertOptions,
  PaginationOptions,
  stripUndefined,
  TypeormRelationOptions,
} from '@libs/utils';

@Injectable()
export class CustomerRepository extends DddRepository<Customer> {
  entityClass = Customer;

  async findByKakaoId(kakaoId: string) {
    return this.entityManager.findOne(this.entityClass, { where: { kakaoId } });
  }

  async find(conditions: { ids?: number[] }, options?: TypeormRelationOptions<Customer>) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({
        id: checkInValue(conditions.ids),
      }),
      ...convertOptions(options),
    });
  }

  async count(conditions: { createdFrom?: Date } = {}) {
    const query = this.createQueryBuilder('customer');

    if (conditions.createdFrom) {
      query.andWhere('customer.createdAt >= :createdFrom', { createdFrom: conditions.createdFrom });
    }

    return query.getCount();
  }

  /**
   * keyword가 숫자(공백·하이픈 허용)면 휴대폰 번호 뒷자리로, 아니면 이름 일부로 찾는다.
   */
  async findAndCount(conditions: { keyword?: string; createdFrom?: Date }, options?: PaginationOptions) {
    const query = this.createQueryBuilder('customer');
    const keyword = conditions.keyword?.trim();

    if (keyword) {
      const digits = keyword.replace(/[\s-]/g, '');

      if (/^\d+$/.test(digits)) {
        query.andWhere(
          new Brackets((b) => b.where("REPLACE(customer.phoneNumber, '-', '') LIKE :phone", { phone: `%${digits}` }))
        );
      } else {
        query.andWhere('customer.name LIKE :name', { name: `%${escapeLike(keyword)}%` });
      }
    }

    if (conditions.createdFrom) {
      query.andWhere('customer.createdAt >= :createdFrom', { createdFrom: conditions.createdFrom });
    }

    return applyPagination(query, options).getManyAndCount();
  }
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
