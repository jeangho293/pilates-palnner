import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { Instructor } from '../domain/instructor.entity';
import {
  applyLikeSearch,
  applyPagination,
  checkInValue,
  convertOptions,
  PaginationOptions,
  stripUndefined,
  TypeormRelationOptions,
} from '@libs/utils';

@Injectable()
export class InstructorRepository extends DddRepository<Instructor> {
  entityClass = Instructor;

  async find(conditions: { ids?: number[]; staffId?: number }, options?: TypeormRelationOptions<Instructor>) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({
        id: checkInValue(conditions.ids),
        staffId: conditions.staffId,
      }),
      ...convertOptions(options),
    });
  }

  async count(conditions: { ids?: number[]; staffId?: number }) {
    return this.entityManager.count(this.entityClass, {
      where: stripUndefined({
        id: checkInValue(conditions.ids),
        staffId: conditions.staffId,
      }),
    });
  }

  async findAndCount(conditions: { isPublic?: boolean; keyword?: string }, options?: PaginationOptions) {
    const query = this.createQueryBuilder('instructor');

    if (conditions.isPublic !== undefined) {
      query.andWhere('instructor.isPublic = :isPublic', { isPublic: conditions.isPublic });
    }

    const likeSearch = applyLikeSearch(
      query,
      { name: 'instructor.name', specialties: 'instructor.specialties' },
      ['name', 'specialties'],
      conditions.keyword
    );

    return applyPagination(likeSearch, options).getManyAndCount();
  }
}
