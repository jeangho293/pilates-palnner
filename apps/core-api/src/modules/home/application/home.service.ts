import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { startOfThisWeek } from '@libs/date';
import { Staff, StaffRole, StaffStatus } from '@modules/staff/domain/staff.entity';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { InstructorRepository } from '@modules/instructor/infrastructure/instructor.entity';
import { CustomerRepository } from '@modules/customer/infrastructure/customer.repository';
import { MyInstructorProfileNotFoundException } from '@modules/instructor/domain/exception';
import { AdminHomeSummaryResponse, HomeSummaryResponse, InstructorHomeSummaryResponse } from '../presentation/dto';

@Injectable()
export class HomeService extends DddService {
  constructor(
    private readonly staffRepository: StaffRepository,
    private readonly instructorRepository: InstructorRepository,
    private readonly customerRepository: CustomerRepository
  ) {
    super();
  }

  /**
   * 같은 엔드포인트라도 로그인한 직원의 역할에 맞는 요약만 준다.
   */
  async summary({ staff }: { staff: Staff }): Promise<HomeSummaryResponse> {
    return staff.role === StaffRole.ADMIN ? this.adminSummary() : this.instructorSummary(staff);
  }

  private async adminSummary(): Promise<AdminHomeSummaryResponse> {
    // NOTE: 단일 센터라 직원·강사 수가 적어 전체를 읽어 센다.
    const [staffs, instructors, customerTotal, customerThisWeek] = await Promise.all([
      this.staffRepository.find({}),
      this.instructorRepository.find({}),
      this.customerRepository.count(),
      this.customerRepository.count({ createdFrom: startOfThisWeek() }),
    ]);

    const countStaff = (predicate: (staff: Staff) => boolean) => staffs.filter(predicate).length;
    const publicCount = instructors.filter((instructor) => instructor.isPublic).length;

    return {
      role: 'admin',
      staff: {
        ready: countStaff((staff) => staff.status === StaffStatus.READY),
        active: countStaff((staff) => staff.status === StaffStatus.ACTIVE),
        exited: countStaff((staff) => staff.status === StaffStatus.EXITED),
        admins: countStaff((staff) => staff.status === StaffStatus.ACTIVE && staff.role === StaffRole.ADMIN),
        instructors: countStaff((staff) => staff.status === StaffStatus.ACTIVE && staff.role === StaffRole.INSTRUCTOR),
      },
      instructors: {
        public: publicCount,
        private: instructors.length - publicCount,
        total: instructors.length,
        needsWriting: instructors.filter((instructor) => instructor.needsWriting()).length,
      },
      customers: { thisWeek: customerThisWeek, total: customerTotal },
    };
  }

  private async instructorSummary(staff: Staff): Promise<InstructorHomeSummaryResponse> {
    const [instructor] = await this.instructorRepository.find({ staffId: staff.id });

    if (!instructor) {
      throw new MyInstructorProfileNotFoundException({ staffId: staff.id });
    }

    return {
      role: 'instructor',
      profile: {
        id: instructor.id,
        name: instructor.name,
        profileImageUrl: instructor.profileImageUrl || null,
        isPublic: instructor.isPublic,
        specialties: instructor.specialties,
        updatedAt: instructor.updatedAt,
      },
    };
  }
}
