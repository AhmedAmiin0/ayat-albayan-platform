import { Module } from '@nestjs/common';
import { StaffShownModule } from '@/modules/people/staff/records/shown';
import { StaffEndingController } from './staff-ending.controller';
import { StaffEndingService } from './staff-ending.service';
import { StaffOpenWork } from './staff-open-work';

@Module({
  imports: [StaffShownModule],
  controllers: [StaffEndingController],
  providers: [StaffEndingService, StaffOpenWork],
})
export class StaffEndingModule {}
