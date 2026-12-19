import { Module } from '@nestjs/common';
import { AdminStaffController } from './presentation/admin-staff.controller';
import { AdminStaffService } from './application/admin-staff.service';
import { StaffRepository } from './infrastructure/staff.repository';
import { InstructorRepository } from '@modules/instructor/infrastructure/instructor.entity';

@Module({
  imports: [],
  controllers: [AdminStaffController],
  providers: [AdminStaffService, StaffRepository, InstructorRepository],
  exports: [StaffRepository],
})
export class StaffModule {}
