import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TokenExpiredError } from '@nestjs/jwt';
import type { Request } from 'express';
import { Context, ContextKey } from '@libs/context';
import { ROLES_KEY } from '@libs/decorators';
import { JwtService } from '@libs/jwt';
import type { StaffRole } from '@modules/staff/domain/staff.entity';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { ForbiddenException, SessionExpiredException, UnauthorizedException } from './auth.exception';

/**
 * 관리자 API 인증 가드.
 * - Authorization: Bearer <accessToken> 을 검증한다.
 * - 토큰의 staffId로 직원을 조회해 ContextKey.STAFF 에 넣는다.
 * - 직원이 없거나 퇴사 상태면 거부한다 (토큰이 남아 있어도 바로 막힌다).
 * - @Roles()로 역할을 지정했으면 그 역할만 통과시킨다 (아니면 403).
 *
 * @example
 * @UseGuards(AuthGuard)
 * @Roles(StaffRole.ADMIN)
 * @Controller('admins/staffs')
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly context: Context,
    private readonly jwtService: JwtService,
    private readonly staffRepository: StaffRepository
  ) {}

  async canActivate(executionContext: ExecutionContext) {
    const request = executionContext.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException({ serverMessage: 'access token이 없습니다.' });
    }

    const { staffId } = this.verify(token);
    const [staff] = await this.staffRepository.find({ ids: [staffId] });

    if (!staff) {
      throw new UnauthorizedException({ serverMessage: `존재하지 않는 직원의 토큰입니다. staffId: ${staffId}` });
    }

    if (staff.isExited()) {
      throw new UnauthorizedException({ serverMessage: `퇴사한 직원의 토큰입니다. staffId: ${staffId}` });
    }

    this.checkRole(executionContext, staff.id, staff.role);

    this.context.set(ContextKey.STAFF, staff);

    return true;
  }

  private checkRole(executionContext: ExecutionContext, staffId: number, role: StaffRole) {
    const roles = this.reflector.getAllAndOverride<StaffRole[] | undefined>(ROLES_KEY, [
      executionContext.getHandler(),
      executionContext.getClass(),
    ]);

    if (roles && roles.length > 0 && !roles.includes(role)) {
      throw new ForbiddenException({
        serverMessage: `허용되지 않은 역할입니다. staffId: ${staffId}, role: ${role}, allowed: ${roles.join(',')}`,
      });
    }
  }

  private extractToken(request: Request) {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];

    return type === 'Bearer' && token ? token : undefined;
  }

  private verify(token: string) {
    try {
      return this.jwtService.verifyAccessToken(token);
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        throw new SessionExpiredException();
      }

      throw new UnauthorizedException({
        serverMessage: `유효하지 않은 access token입니다. ${(error as Error).message}`,
      });
    }
  }
}
