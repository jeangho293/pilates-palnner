import { Body, Controller, Get, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CustomerAuthGuard } from '@libs/guards';
import { Context, ContextKey } from '@libs/context';
import { Customer } from '../domain/customer.entity';
import { CustomerAuthService } from '../application/customer-auth.service';
import { CustomerMeService } from '../application/customer-me.service';
import { CustomerMeUpdateDto, DevLoginDto, KakaoAuthorizeQueryDto, KakaoLoginDto } from './dto';

/** 고객 웹 로그인 (로그인 없이 호출) */
@Controller('customers/auth')
export class CustomerAuthController {
  constructor(private readonly customerAuthService: CustomerAuthService) {}

  @Get('config')
  config() {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = this.customerAuthService.config();

    // 4. Send response
    return { data };
  }

  @Get('kakao/authorize-url')
  kakaoAuthorizeUrl(@Query() query: KakaoAuthorizeQueryDto) {
    // 1. Destructure body, params, query
    const { redirectUri, state } = query;

    // 2. Get context
    // 3. Get result
    const data = this.customerAuthService.kakaoAuthorizeUrl({ redirectUri, state });

    // 4. Send response
    return { data };
  }

  @Post('kakao')
  async kakaoLogin(@Body() body: KakaoLoginDto) {
    // 1. Destructure body, params, query
    const { code, redirectUri } = body;

    // 2. Get context
    // 3. Get result
    const data = await this.customerAuthService.loginWithKakao({ code, redirectUri });

    // 4. Send response
    return { data };
  }

  @Post('dev-login')
  async devLogin(@Body() body: DevLoginDto) {
    // 1. Destructure body, params, query
    const { key, name } = body;

    // 2. Get context
    // 3. Get result
    const data = await this.customerAuthService.devLogin({ key, name });

    // 4. Send response
    return { data };
  }
}

/** 고객 본인 정보 */
@UseGuards(CustomerAuthGuard)
@Controller('customers/me')
export class CustomerMeController {
  constructor(
    private readonly context: Context,
    private readonly customerMeService: CustomerMeService
  ) {}

  @Get()
  retrieve() {
    // 1. Destructure body, params, query
    // 2. Get context
    const customer = this.context.get<Customer>(ContextKey.CUSTOMER);

    // 3. Get result
    const data = this.customerMeService.retrieve(customer);

    // 4. Send response
    return { data };
  }

  @Put()
  async update(@Body() body: CustomerMeUpdateDto) {
    // 1. Destructure body, params, query
    const { name, phoneNumber, agreePrivacy } = body;

    // 2. Get context
    const customer = this.context.get<Customer>(ContextKey.CUSTOMER);

    // 3. Get result
    const data = await this.customerMeService.update({ customer, name, phoneNumber, agreePrivacy });

    // 4. Send response
    return { data };
  }
}
