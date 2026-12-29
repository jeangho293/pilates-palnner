import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { PaginationOptions } from '@libs/utils';
import { MembershipProduct, MembershipProductStatus } from '../domain/membership-product.entity';
import { MembershipProductNotFoundException } from '../domain/exception';
import { MembershipProductRepository } from '../infrastructure/membership-product.repository';
import { MembershipProductCreateDto, MembershipProductResponseDto } from '../presentation/dto';

@Injectable()
export class MembershipProductService extends DddService {
  constructor(private readonly membershipProductRepository: MembershipProductRepository) {
    super();
  }

  async list({ status }: { status?: MembershipProductStatus }, options?: PaginationOptions) {
    const [products, total] = await this.membershipProductRepository.findAndCount({ status }, options);

    return { products: products.map((product) => product.toInstance(MembershipProductResponseDto)), total };
  }

  async create(args: MembershipProductCreateDto) {
    const product = MembershipProduct.of(args);

    await this.membershipProductRepository.save([product]);

    return product.toInstance(MembershipProductResponseDto);
  }

  async stopSale({ id }: { id: number }) {
    const product = await this.getProduct(id);

    product.stopSale();

    await this.membershipProductRepository.save([product]);
  }

  async resumeSale({ id }: { id: number }) {
    const product = await this.getProduct(id);

    product.resumeSale();

    await this.membershipProductRepository.save([product]);
  }

  async getProduct(id: number) {
    const [product] = await this.membershipProductRepository.find({ ids: [id] });

    if (!product) {
      throw new MembershipProductNotFoundException({ id });
    }

    return product;
  }
}
