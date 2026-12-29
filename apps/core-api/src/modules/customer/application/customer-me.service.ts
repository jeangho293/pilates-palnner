import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { today } from '@libs/date';
import { Customer } from '../domain/customer.entity';
import { CustomerRepository } from '../infrastructure/customer.repository';

/** 고객 본인 정보 — 휴대폰 번호는 본인에게만 그대로 보여 준다 */
@Injectable()
export class CustomerMeService extends DddService {
  constructor(private readonly customerRepository: CustomerRepository) {
    super();
  }

  retrieve(customer: Customer) {
    return {
      id: customer.id,
      name: customer.name,
      phoneNumber: customer.phoneNumber ?? null,
      privacyAgreedOn: customer.privacyAgreedOn ?? null,
      needsProfile: customer.needsProfile,
    };
  }

  async update({
    customer,
    name,
    phoneNumber,
    agreePrivacy,
  }: {
    customer: Customer;
    name: string;
    phoneNumber: string;
    agreePrivacy?: boolean;
  }) {
    customer.updateProfile({ name, phoneNumber, agreePrivacy, now: today('YYYY-MM-DD HH:mm:ss') });

    await this.customerRepository.save([customer]);

    return this.retrieve(customer);
  }
}
