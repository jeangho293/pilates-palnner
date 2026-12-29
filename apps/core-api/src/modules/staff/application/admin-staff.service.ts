import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { StaffRepository } from '../infrastructure/staff.repository';
import { PaginationOptions } from '@libs/utils';
import { Staff, StaffRole, StaffStatus } from '../domain/staff.entity';
import { AdminStaffDetailResponseDto, AdminStaffResponseDto, StaffCreateDto } from '../presentation/dto';
import {
  CannotExitSelfException,
  InvalidCurrentPasswordException,
  NotMatchedNewPasswordException,
  StaffAlreadyExistsException,
  StaffNotFoundException,
} from '../domain/exception';
import { Transactional } from '@libs/decorators';
import { Instructor } from '@modules/instructor/domain/instructor.entity';
import { InstructorRepository } from '@modules/instructor/infrastructure/instructor.entity';

@Injectable()
export class AdminStaffService extends DddService {
  constructor(
    private readonly staffRepository: StaffRepository,
    private readonly instructorRepository: InstructorRepository
  ) {
    super();
  }

  @Transactional()
  async create({ name, email, password, role }: StaffCreateDto) {
    const [existingStaff] = await this.staffRepository.find({ email });

    if (existingStaff) {
      throw new StaffAlreadyExistsException({ email });
    }

    const newStaff = Staff.of({ name, email, password, role });

    await this.staffRepository.save([newStaff]);

    if (newStaff.role === StaffRole.INSTRUCTOR) {
      const newInstructor = Instructor.of({
        staffId: newStaff.id,
        name,
        career: '',
        specialties: [],
        introduction: '',
      });

      await this.instructorRepository.save([newInstructor]);
    }
  }

  async list() {}

  async search({ statuses, keyword }: { statuses?: StaffStatus[]; keyword?: string }, options?: PaginationOptions) {
    const [staffs, total] = await this.staffRepository.findAndCount({ statuses, keyword }, options);

    return { staffs: staffs.map((staff) => staff.toInstance(AdminStaffResponseDto)), total };
  }

  async retrieve({ id }: { id: number }) {
    const [staff] = await this.staffRepository.find({ ids: [id] });

    if (!staff) {
      throw new StaffNotFoundException({ id });
    }

    const [instructor] =
      staff.role === StaffRole.INSTRUCTOR ? await this.instructorRepository.find({ staffId: staff.id }) : [];

    return staff.toInstance(AdminStaffDetailResponseDto, { instructor: instructor ?? null });
  }

  async changeName({ staff, id, name }: { staff?: Staff; id: number; name: string }) {
    let targetStaff: Staff;

    if (staff) {
      targetStaff = staff;
    } else {
      [targetStaff] = await this.staffRepository.find({ ids: [id] });

      if (!targetStaff) {
        throw new StaffNotFoundException({ id });
      }
    }

    targetStaff.update({ name });

    await this.staffRepository.save([targetStaff]);
  }

  async changePassword({
    staff,
    currentPassword,
    newPassword,
    confirmNewPassword,
  }: {
    staff: Staff;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) {
    if (newPassword !== confirmNewPassword) {
      throw new NotMatchedNewPasswordException();
    }

    if (!staff.isCorrectPassword(currentPassword)) {
      throw new InvalidCurrentPasswordException({ id: staff.id });
    }

    staff.changePassword(newPassword);

    await this.staffRepository.save([staff]);
  }

  @Transactional()
  async exit({ staff, id }: { staff: Staff; id: number }) {
    const [targetStaff] = await this.staffRepository.find({ ids: [id] });

    if (!targetStaff) {
      throw new StaffNotFoundException({ id });
    }

    if (staff.id === targetStaff.id) {
      throw new CannotExitSelfException({ id });
    }

    targetStaff.exit();

    await this.staffRepository.save([targetStaff]);

    if (targetStaff.role === StaffRole.INSTRUCTOR) {
      const [instructor] = await this.instructorRepository.find({ staffId: targetStaff.id });

      if (instructor) {
        instructor.changePublic(false);
        await this.instructorRepository.save([instructor]);
      }
    }
  }

  async reinstate({ id }: { id: number }) {
    const staff = await this.getStaff(id);

    staff.reinstate();

    await this.staffRepository.save([staff]);
  }

  /**
   * 관리자가 직원의 비밀번호를 새로 정한다. 현재 비밀번호는 묻지 않는다.
   */
  async resetPassword({ id, password }: { id: number; password: string }) {
    const staff = await this.getStaff(id);

    staff.changePassword(password);

    await this.staffRepository.save([staff]);
  }

  private async getStaff(id: number) {
    const [staff] = await this.staffRepository.find({ ids: [id] });

    if (!staff) {
      throw new StaffNotFoundException({ id });
    }

    return staff;
  }
}
