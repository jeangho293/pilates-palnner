import dayjs from 'dayjs';
import type { DataSource } from 'typeorm';
import type { CalendarDate } from '@libs/types';
import { Staff, StaffStatus } from '@modules/staff/domain/staff.entity';
import { Instructor } from '@modules/instructor/domain/instructor.entity';
import { Customer } from '@modules/customer/domain/customer.entity';
import { buildDemoCustomers, DEFAULT_PASSWORD, DEMO_STAFFS } from './demo-data';
import { seedDemoMvp2 } from './seed-demo-mvp2';

const SEED_TX_ID = 'seed';

/**
 * 데모 데이터를 넣는다. 이미 있는 직원(email)·강사 프로필(staffId)·고객(kakaoId)은 건너뛰므로
 * 여러 번 실행해도 중복되지 않고, 기존 데이터를 바꾸지 않는다.
 */
export async function seedDemo(dataSource: DataSource, options: { mvp2?: boolean } = { mvp2: true }) {
  const now = dayjs();
  const result = {
    staffs: 0,
    instructors: 0,
    customers: 0,
    mvp2: { products: 0, sessions: 0, consultations: 0, members: 0 },
  };

  await dataSource.transaction(async (manager) => {
    for (const demo of DEMO_STAFFS) {
      let staff = await manager.findOne(Staff, { where: { email: demo.email } });

      if (!staff) {
        staff = Staff.of({
          email: demo.email,
          password: demo.password ?? DEFAULT_PASSWORD,
          name: demo.name,
          role: demo.role,
        });
        staff.status = demo.exited
          ? StaffStatus.EXITED
          : demo.lastLoginHoursAgo === null
            ? StaffStatus.READY
            : StaffStatus.ACTIVE;
        staff.lastLoginOn =
          demo.lastLoginHoursAgo === null
            ? null
            : (now.subtract(demo.lastLoginHoursAgo, 'hour').format('YYYY-MM-DD HH:mm:ss') as CalendarDate);
        staff.exitedOn = demo.exited ? (now.subtract(30, 'day').format('YYYY-MM-DD HH:mm:ss') as CalendarDate) : null;
        staff.createdAt = now.subtract(demo.createdDaysAgo, 'day').toDate();
        staff.setTxId(SEED_TX_ID);

        await manager.save(Staff, staff);
        result.staffs++;
      }

      if (!demo.profile) {
        continue;
      }

      const existingProfile = await manager.findOne(Instructor, { where: { staffId: staff.id } });

      if (!existingProfile) {
        const instructor = Instructor.of({ staffId: staff.id, ...demo.profile });
        instructor.updateProfile(demo.profile);
        instructor.changePublic(demo.profile.isPublic);
        instructor.createdAt = staff.createdAt;
        instructor.setTxId(SEED_TX_ID);

        await manager.save(Instructor, instructor);
        result.instructors++;
      }
    }

    for (const demo of buildDemoCustomers(now)) {
      const exists = await manager.exists(Customer, { where: { kakaoId: demo.kakaoId } });

      if (!exists) {
        const customer = manager.create(Customer, demo);
        customer.setTxId(SEED_TX_ID);

        await manager.save(Customer, customer);
        result.customers++;
      }
    }

    if (options.mvp2) {
      result.mvp2 = await seedDemoMvp2(manager, now);
    }
  });

  return result;
}
