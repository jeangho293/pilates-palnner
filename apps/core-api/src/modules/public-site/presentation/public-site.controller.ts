import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Matches } from 'class-validator';
import { ClassType } from '@libs/enums';
import { PublicSiteService } from '../application/public-site.service';

class PublicClassSessionQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from은 YYYY-MM-DD 형식이어야 합니다.' })
  from: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to는 YYYY-MM-DD 형식이어야 합니다.' })
  to: string;

  @IsEnum(ClassType)
  @IsOptional()
  classType?: ClassType;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  instructorId?: number;
}

/** 고객 웹 공개 정보 (로그인 없이) */
@Controller('public')
export class PublicSiteController {
  constructor(private readonly publicSiteService: PublicSiteService) {}

  @Get('membership-products')
  async membershipProducts() {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.publicSiteService.membershipProducts();

    // 4. Send response
    return { data };
  }

  @Get('instructors')
  async instructors() {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.publicSiteService.instructors();

    // 4. Send response
    return { data };
  }

  @Get('instructors/:id')
  async instructor(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.publicSiteService.instructor(id);

    // 4. Send response
    return { data };
  }

  @Get('class-sessions')
  async classSessions(@Query() query: PublicClassSessionQueryDto) {
    // 1. Destructure body, params, query
    const { from, to, classType, instructorId } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.publicSiteService.classSessions({ from, to, classType, instructorId });

    // 4. Send response
    return { data };
  }
}
