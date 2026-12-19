import { DddService } from '@libs/ddd';
import { Transactional } from '@libs/decorators';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { JwtService } from '@libs/jwt';
import { AuthLoginDto } from '../presentation/dto';
import { StaffNotFoundEmailException, StaffRoleNotAllowedException } from '@modules/staff/domain/exception';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AdminAuthService extends DddService {
  constructor(
    private readonly staffRepository: StaffRepository,
    private readonly jwtService: JwtService
  ) {
    super();
  }

  @Transactional()
  async login({ email, password }: AuthLoginDto) {
    const [staff] = await this.staffRepository.find({ email });

    if (!staff) {
      throw new StaffNotFoundEmailException({ email });
    }

    if (staff.isExited()) {
      throw new StaffRoleNotAllowedException({
        clientMessage: '퇴사한 직원은 로그인할 수 없습니다.',
        serverMessage: `퇴사한 직원은 로그인할 수 없습니다. email: ${email}`,
      });
    }

    staff.verifyPassword(password);

    const accessToken = this.jwtService.signAccessToken({ staffId: staff.id });

    return { accessToken };
  }
}
