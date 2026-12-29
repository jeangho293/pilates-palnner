import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { InstructorModule } from '@modules/instructor/instructor.module';
import { CustomerModule } from '@modules/customer/customer.module';
import { HomeService } from './application/home.service';
import { HomeController } from './presentation/home.controller';

@Module({
  imports: [StaffModule, InstructorModule, CustomerModule],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
