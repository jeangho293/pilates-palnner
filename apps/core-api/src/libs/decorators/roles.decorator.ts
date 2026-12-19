import { SetMetadata } from '@nestjs/common';
import type { StaffRole } from '@modules/staff/domain/staff.entity';

export const ROLES_KEY = 'roles';

/**
 * API를 호출할 수 있는 직원 역할을 지정한다. AuthGuard가 로그인 확인 후 함께 검사한다.
 * 컨트롤러(클래스)와 메서드에 모두 붙일 수 있고, 메서드에 붙인 값이 우선한다.
 * 붙이지 않으면 로그인한 직원 모두 호출할 수 있다.
 *
 * @example
 * @UseGuards(AuthGuard)
 * @Roles(StaffRole.ADMIN)
 * @Controller('admins/staffs')
 */
export const Roles = (...roles: StaffRole[]) => SetMetadata(ROLES_KEY, roles);
