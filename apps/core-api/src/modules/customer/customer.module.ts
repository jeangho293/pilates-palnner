import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { CustomerRepository } from './infrastructure/customer.repository';
import { KakaoClient } from './infrastructure/kakao.client';
import { AdminCustomerService } from './application/admin-customer.service';
import { CustomerAuthService } from './application/customer-auth.service';
import { CustomerMeService } from './application/customer-me.service';
import { AdminCustomerController } from './presentation/admin-customer.controller';
import { CustomerAuthController, CustomerMeController } from './presentation/customer-web.controller';

@Module({
  // NOTE: AuthGuard가 StaffRepository를 쓴다.
  imports: [StaffModule],
  controllers: [AdminCustomerController, CustomerAuthController, CustomerMeController],
  providers: [CustomerRepository, KakaoClient, AdminCustomerService, CustomerAuthService, CustomerMeService],
  exports: [CustomerRepository],
})
export class CustomerModule {}
