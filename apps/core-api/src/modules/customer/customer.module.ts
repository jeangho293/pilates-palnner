import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { CustomerRepository } from './infrastructure/customer.repository';
import { AdminCustomerService } from './application/admin-customer.service';
import { AdminCustomerController } from './presentation/admin-customer.controller';

@Module({
  // NOTE: AuthGuard가 StaffRepository를 쓴다.
  imports: [StaffModule],
  controllers: [AdminCustomerController],
  providers: [CustomerRepository, AdminCustomerService],
  exports: [CustomerRepository],
})
export class CustomerModule {}
