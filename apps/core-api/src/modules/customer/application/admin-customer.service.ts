import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { PaginationOptions } from '@libs/utils';
import { startOfThisWeek } from '@libs/date';
import { CustomerRepository } from '../infrastructure/customer.repository';
import { AdminCustomerDetailResponseDto, AdminCustomerResponseDto, CustomerJoinedFilter } from '../presentation/dto';
import { CustomerNotFoundException } from '../domain/exception';

@Injectable()
export class AdminCustomerService extends DddService {
  constructor(private readonly customerRepository: CustomerRepository) {
    super();
  }

  async search({ keyword, joined }: { keyword?: string; joined?: CustomerJoinedFilter }, options?: PaginationOptions) {
    const createdFrom = joined === 'thisWeek' ? startOfThisWeek() : undefined;

    const [customers, total] = await this.customerRepository.findAndCount({ keyword, createdFrom }, options);

    return {
      customers: customers.map((customer) =>
        customer.toInstance(AdminCustomerResponseDto, { phoneNumberMasked: customer.maskedPhoneNumber })
      ),
      total,
    };
  }

  async retrieve({ id }: { id: number }) {
    const customer = await this.getCustomer(id);

    return customer.toInstance(AdminCustomerDetailResponseDto, {
      phoneNumberMasked: customer.maskedPhoneNumber,
      kakaoLinked: Boolean(customer.kakaoId),
    });
  }

  /**
   * 관리자가 '번호 보기'를 눌렀을 때만 전체 휴대폰 번호를 준다.
   */
  async retrievePhoneNumber({ id }: { id: number }) {
    const customer = await this.getCustomer(id);

    return { phoneNumber: customer.phoneNumber || null };
  }

  private async getCustomer(id: number) {
    const [customer] = await this.customerRepository.find({ ids: [id] });

    if (!customer) {
      throw new CustomerNotFoundException({ id });
    }

    return customer;
  }
}
