import { Module } from '@nestjs/common';
import { InstructorModule } from '@modules/instructor/instructor.module';
import { ClassSessionModule } from '@modules/class-session/class-session.module';
import { MembershipProductModule } from '@modules/membership-product/membership-product.module';
import { PublicSiteService } from './application/public-site.service';
import { PublicSiteController } from './presentation/public-site.controller';

@Module({
  imports: [InstructorModule, ClassSessionModule, MembershipProductModule],
  controllers: [PublicSiteController],
  providers: [PublicSiteService],
})
export class PublicSiteModule {}
