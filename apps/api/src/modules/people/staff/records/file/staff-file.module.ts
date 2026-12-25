import { Module } from '@nestjs/common';
import { StaffShownModule } from '@/modules/people/staff/records/shown';
import { StaffFileService } from './staff-file.service';
import { StaffController } from './staff.controller';
import { StaffMemberWriter } from './staff-member.writer';

@Module({
  imports: [StaffShownModule],
  controllers: [StaffController],
  providers: [StaffFileService, StaffMemberWriter],
})
export class StaffFileModule {}
