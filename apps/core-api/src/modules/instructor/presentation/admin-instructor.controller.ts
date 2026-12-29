import {
  Body,
  type CallHandler,
  Controller,
  type ExecutionContext,
  PayloadTooLargeException,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IMAGE_MAX_BYTES, type UploadedImageFile } from '@libs/storage';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { AdminInstructorService } from '../application/admin-instructor.service';
import { InstructorPhotoTooLargeException } from '../domain/exception';
import {
  AdminInstructorQueryDto,
  AdminInstructorUpdateDto,
  InstructorChangePublicDto,
  InstructorProfileUpdateDto,
} from './dto';

/**
 * multipart의 file 필드를 메모리로 받는다(최대 5MB). 형식은 서비스가 파일 내용으로 확인한다.
 * multer의 용량 초과 오류(413, 영어 문구)는 도메인 예외(400 PHOTO_TOO_LARGE)로 바꾼다.
 */
class PhotoInterceptor extends FileInterceptor('file', { limits: { fileSize: IMAGE_MAX_BYTES, files: 1 } }) {
  async intercept(context: ExecutionContext, next: CallHandler) {
    try {
      return await super.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) {
        throw new InstructorPhotoTooLargeException();
      }
      throw error;
    }
  }
}

@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/instructors')
export class AdminInstructorController {
  constructor(
    private readonly context: Context,
    private readonly adminInstructorService: AdminInstructorService
  ) {}

  @Get('search')
  async search(@Query() query: AdminInstructorQueryDto) {
    // 1. Destructure body, params, query
    const { keyword, isPublic, ...options } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.adminInstructorService.search({ keyword, isPublic }, options);

    // 4. Send response
    return { data };
  }

  @Get('me')
  @Roles(StaffRole.INSTRUCTOR)
  async retrieveMine() {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.adminInstructorService.retrieveMine({ staff });

    // 4. Send response
    return { data };
  }

  @Put('me')
  @Roles(StaffRole.INSTRUCTOR)
  async updateMine(@Body() body: InstructorProfileUpdateDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    await this.adminInstructorService.updateMine({ staff, ...body });

    // 4. Send response
    return { data: {} };
  }

  @Post('me/photo')
  @Roles(StaffRole.INSTRUCTOR)
  @UseInterceptors(PhotoInterceptor)
  async changeMyPhoto(@UploadedFile() file: UploadedImageFile) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.adminInstructorService.changePhoto({ staff, file });

    // 4. Send response
    return { data };
  }

  @Delete('me/photo')
  @Roles(StaffRole.INSTRUCTOR)
  async removeMyPhoto() {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    await this.adminInstructorService.removePhoto({ staff });

    // 4. Send response
    return { data: {} };
  }

  @Get(':id')
  async retrieve(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminInstructorService.retrieve({ id });

    // 4. Send response
    return { data };
  }

  @Put(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: AdminInstructorUpdateDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    await this.adminInstructorService.update({ id, ...body });

    // 4. Send response
    return { data: {} };
  }

  @Put(':id/public')
  async changePublicStatus(@Param('id', ParseIntPipe) id: number, @Body() body: InstructorChangePublicDto) {
    // 1. Destructure body, params, query
    const { isPublic } = body;

    // 2. Get context
    // 3. Get result
    await this.adminInstructorService.changePublicStatus({ id, isPublic });

    // 4. Send response
    return { data: {} };
  }

  @Post(':id/photo')
  @UseInterceptors(PhotoInterceptor)
  async changePhoto(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: UploadedImageFile) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminInstructorService.changePhoto({ id, file });

    // 4. Send response
    return { data };
  }

  @Delete(':id/photo')
  async removePhoto(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    await this.adminInstructorService.removePhoto({ id });

    // 4. Send response
    return { data: {} };
  }
}
