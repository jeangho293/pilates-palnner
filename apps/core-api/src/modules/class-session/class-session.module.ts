import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { InstructorModule } from '@modules/instructor/instructor.module';
import { ClassSessionRepository } from './infrastructure/class-session.repository';
import { ClassSessionService } from './application/class-session.service';
import { BookedCountReader } from './application/booked-count.reader';
import { ClassSessionController } from './presentation/class-session.controller';

@Module({
  imports: [StaffModule, InstructorModule],
  controllers: [ClassSessionController],
  providers: [ClassSessionRepository, ClassSessionService, BookedCountReader],
  exports: [ClassSessionRepository, ClassSessionService],
})
export class ClassSessionModule {}
