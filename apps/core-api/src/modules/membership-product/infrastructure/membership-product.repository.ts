import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { applyPagination, checkInValue, PaginationOptions, stripUndefined } from '@libs/utils';
import { MembershipProduct, MembershipProductStatus } from '../domain/membership-product.entity';

@Injectable()
export class MembershipProductRepository extends DddRepository<MembershipProduct> {
  entityClass = MembershipProduct;

  async find(conditions: { ids?: number[] }) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({ id: checkInValue(conditions.ids) }),
    });
  }

  async findAndCount(conditions: { status?: MembershipProductStatus }, options?: PaginationOptions) {
    const query = this.createQueryBuilder('product');

    if (conditions.status) {
      query.andWhere('product.status = :status', { status: conditions.status });
    }

    if (!options?.sort) {
      query.orderBy('product.id', 'DESC');
    }

    return applyPagination(query, options).getManyAndCount();
  }
}
