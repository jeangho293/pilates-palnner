import { Customer } from '@modules/customer/domain/customer.entity';
import { Instructor } from '@modules/instructor/domain/instructor.entity';
import { Member } from '@modules/member/domain/member.entity';
import { Membership } from '@modules/member/domain/membership.entity';
import { MembershipAdjustment } from '@modules/member/domain/membership-adjustment.entity';
import { Staff } from '@modules/staff/domain/staff.entity';
import { ClassSession } from '@modules/class-session/domain/class-session.entity';
import { MembershipProduct } from '@modules/membership-product/domain/membership-product.entity';
import { Consultation } from '@modules/consultation/domain/consultation.entity';
import { ConsultationNote } from '@modules/consultation/domain/consultation-note.entity';
import { ConsultationStageHistory } from '@modules/consultation/domain/consultation-stage-history.entity';
import { MembershipHolding } from '@modules/member/domain/membership-holding.entity';
import { CenterSetting } from '@modules/center-setting/domain/center-setting.entity';
import { Reservation } from '@modules/reservation/domain/reservation.entity';
import { AttendanceCorrection } from '@modules/reservation/domain/attendance-correction.entity';
import { Payment } from '@modules/payment/domain/payment.entity';

export default [
  Staff,
  Instructor,
  Customer,
  Member,
  Membership,
  MembershipAdjustment,
  MembershipProduct,
  ClassSession,
  Consultation,
  ConsultationNote,
  ConsultationStageHistory,
  MembershipHolding,
  CenterSetting,
  Reservation,
  AttendanceCorrection,
  Payment,
];
