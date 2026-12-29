import { DddService } from '@libs/ddd';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { JwtService } from '@libs/jwt';
import { AuthLoginDto } from '../presentation/dto';
import {
  NotCorrectPasswordException,
  StaffExitedException,
  StaffNotFoundEmailException,
} from '@modules/staff/domain/exception';
import { Injectable } from '@nestjs/common';
import { today } from '@libs/date';

@Injectable()
export class AdminAuthService extends DddService {
  constructor(
    private readonly staffRepository: StaffRepository,
    private readonly jwtService: JwtService
  ) {
    super();
  }

  async login({ email, password }: AuthLoginDto) {
    const [staff] = await this.staffRepository.find({ email });

    if (!staff) {
      throw new StaffNotFoundEmailException({ email });
    }

    if (staff.isExited()) {
      throw new StaffExitedException({ email });
    }

    if (!staff.isCorrectPassword(password)) {
      throw new NotCorrectPasswordException({ email });
    }

    const accessToken = this.jwtService.signAccessToken({ staffId: staff.id });

    if (staff.isReady()) {
      staff.activate();
    }

    staff.update({ lastLoginOn: today('YYYY-MM-DD HH:mm:ss') });

    await this.staffRepository.save([staff]);

    return { accessToken };
  }
}
