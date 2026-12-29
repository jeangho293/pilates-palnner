import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { TokenExpiredError } from '@nestjs/jwt';
import type { Request } from 'express';
import { Context, ContextKey } from '@libs/context';
import { JwtService } from '@libs/jwt';
import { CustomerRepository } from '@modules/customer/infrastructure/customer.repository';
import { SessionExpiredException, UnauthorizedException } from './auth.exception';

/**
 * 고객 API 인증 가드 (고객 웹).
 * - Authorization: Bearer <고객 토큰> 을 검증한다. 직원 토큰은 거부한다.
 * - 토큰의 customerId로 고객을 조회해 ContextKey.CUSTOMER 에 넣는다. 탈퇴(삭제)한 고객이면 거부한다.
 *
 * @example
 * @UseGuards(CustomerAuthGuard)
 * @Controller('customers/me')
 */
@Injectable()
export class CustomerAuthGuard implements CanActivate {
  constructor(
    private readonly context: Context,
    private readonly jwtService: JwtService,
    private readonly customerRepository: CustomerRepository
  ) {}

  async canActivate(executionContext: ExecutionContext) {
    const request = executionContext.switchToHttp().getRequest<Request>();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException({ serverMessage: '고객 토큰이 없습니다.' });
    }

    const { customerId } = this.verify(token);
    const [customer] = await this.customerRepository.find({ ids: [customerId] });

    if (!customer) {
      throw new UnauthorizedException({ serverMessage: `존재하지 않는 고객의 토큰입니다. customerId: ${customerId}` });
    }

    this.context.set(ContextKey.CUSTOMER, customer);

    return true;
  }

  private verify(token: string) {
    try {
      return this.jwtService.verifyCustomerToken(token);
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        throw new SessionExpiredException();
      }

      throw new UnauthorizedException({ serverMessage: `유효하지 않은 고객 토큰입니다. ${(error as Error).message}` });
    }
  }
}
