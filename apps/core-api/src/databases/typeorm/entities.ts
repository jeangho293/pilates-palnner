import { Customer } from '@modules/customer/domain/customer.entity';
import { Instructor } from '@modules/instructor/domain/instructor.entity';
import { Member } from '@modules/member/domain/member.entity';
import { Staff } from '@modules/staff/domain/staff.entity';
import { ClassSession } from '@modules/class-session/domain/class-session.entity';
import { MembershipProduct } from '@modules/membership-product/domain/membership-product.entity';

export default [Staff, Member, Instructor, Customer, MembershipProduct, ClassSession];
