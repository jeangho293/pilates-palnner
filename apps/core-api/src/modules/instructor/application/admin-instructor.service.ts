import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { InstructorRepository } from '../infrastructure/instructor.entity';
import { PaginationOptions } from '@libs/utils';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { AdminInstructorResponseDto, AdminInstructorUpdateDto, InstructorProfileUpdateDto } from '../presentation/dto';
import {
  InstructorNotFoundException,
  InstructorPhotoInvalidTypeException,
  InstructorPhotoRequiredException,
  InstructorPhotoTooLargeException,
  InstructorStaffExitedException,
  MyInstructorProfileNotFoundException,
} from '../domain/exception';
import { StaffNotFoundException } from '@modules/staff/domain/exception';
import { Staff, StaffStatus } from '@modules/staff/domain/staff.entity';
import { Instructor } from '../domain/instructor.entity';
import { detectImageExtension, FileStorage, IMAGE_MAX_BYTES, UploadedImageFile } from '@libs/storage';

@Injectable()
export class AdminInstructorService extends DddService {
  constructor(
    private readonly instructorRepository: InstructorRepository,
    private readonly staffRepository: StaffRepository,
    private readonly fileStorage: FileStorage
  ) {
    super();
  }

  async search({ keyword, isPublic }: { keyword?: string; isPublic?: boolean }, options?: PaginationOptions) {
    const [instructors, total] = await this.instructorRepository.findAndCount({ keyword, isPublic }, options);

    const staffIds = instructors.map((instructors) => instructors.staffId);

    const staffs = await this.staffRepository.find({ ids: staffIds });

    const staffMap = new Map(staffs.map((staff) => [staff.id, staff]));

    return {
      instructors: instructors.map((instructor) =>
        instructor.toInstance(AdminInstructorResponseDto, { staff: staffMap.get(instructor.staffId) })
      ),
      total,
    };
  }

  async retrieve({ id }: { id: number }) {
    const instructor = await this.getInstructor(id);
    const staff = await this.getStaff(instructor.staffId);

    return instructor.toInstance(AdminInstructorResponseDto, { staff });
  }

  async update({ id, isPublic, ...profile }: { id: number } & AdminInstructorUpdateDto) {
    const instructor = await this.getInstructor(id);

    if (isPublic !== undefined) {
      await this.assertCanChangePublic(instructor, isPublic);
      instructor.changePublic(isPublic);
    }

    instructor.updateProfile(profile);

    await this.instructorRepository.save([instructor]);
  }

  async changePublicStatus({ id, isPublic }: { id: number; isPublic: boolean }) {
    const instructor = await this.getInstructor(id);

    await this.assertCanChangePublic(instructor, isPublic);

    instructor.changePublic(isPublic);

    await this.instructorRepository.save([instructor]);
  }

  /**
   * 로그인한 강사 본인의 프로필. 관리자처럼 강사 프로필이 없는 직원이면 404.
   */
  async retrieveMine({ staff }: { staff: Staff }) {
    const instructor = await this.getMyInstructor(staff);

    return instructor.toInstance(AdminInstructorResponseDto, { staff });
  }

  /**
   * 강사 본인은 소개 내용만 바꾼다. 공개 여부는 DTO에 없어 바꿀 수 없다.
   */
  async updateMine({ staff, ...profile }: { staff: Staff } & InstructorProfileUpdateDto) {
    const instructor = await this.getMyInstructor(staff);

    instructor.updateProfile(profile);

    await this.instructorRepository.save([instructor]);
  }

  /**
   * 사진을 저장하고 profileImageUrl을 바꾼다. 관리자는 id로, 강사는 본인(staff) 프로필만.
   */
  async changePhoto({ id, staff, file }: { id?: number; staff?: Staff; file?: UploadedImageFile }) {
    const extension = this.validatePhoto(file);
    const instructor = staff ? await this.getMyInstructor(staff) : await this.getInstructor(id);
    const previousUrl = instructor.profileImageUrl;

    const profileImageUrl = await this.fileStorage.save({ directory: 'instructors', extension, buffer: file.buffer });

    instructor.changeProfileImage(profileImageUrl);

    await this.instructorRepository.save([instructor]);
    await this.fileStorage.remove(previousUrl);

    return { profileImageUrl };
  }

  async removePhoto({ id, staff }: { id?: number; staff?: Staff }) {
    const instructor = staff ? await this.getMyInstructor(staff) : await this.getInstructor(id);
    const previousUrl = instructor.profileImageUrl;

    instructor.changeProfileImage(null);

    await this.instructorRepository.save([instructor]);
    await this.fileStorage.remove(previousUrl);
  }

  private validatePhoto(file?: UploadedImageFile) {
    if (!file?.buffer?.length) {
      throw new InstructorPhotoRequiredException();
    }

    if (file.size > IMAGE_MAX_BYTES) {
      throw new InstructorPhotoTooLargeException({ size: file.size });
    }

    const extension = detectImageExtension(file.buffer);

    if (!extension) {
      throw new InstructorPhotoInvalidTypeException();
    }

    return extension;
  }

  private async assertCanChangePublic(instructor: Instructor, isPublic: boolean) {
    if (!isPublic) {
      return;
    }

    const staff = await this.getStaff(instructor.staffId);

    if (staff.status === StaffStatus.EXITED) {
      throw new InstructorStaffExitedException({ staffId: instructor.staffId });
    }
  }

  private async getInstructor(id: number) {
    const [instructor] = await this.instructorRepository.find({ ids: [id] });

    if (!instructor) {
      throw new InstructorNotFoundException({ id });
    }

    return instructor;
  }

  private async getMyInstructor(staff: Staff) {
    const [instructor] = await this.instructorRepository.find({ staffId: staff.id });

    if (!instructor) {
      throw new MyInstructorProfileNotFoundException({ staffId: staff.id });
    }

    return instructor;
  }

  private async getStaff(id: number) {
    const [staff] = await this.staffRepository.find({ ids: [id] });

    if (!staff) {
      throw new StaffNotFoundException({ id });
    }

    return staff;
  }
}
