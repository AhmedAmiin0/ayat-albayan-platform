import { Module } from '@nestjs/common';
import { StaffShownModule } from '@/modules/people/staff/records/shown';
import { StaffListController } from './staff-list.controller';
import { StaffListService } from './staff-list.service';
import { StaffListShown } from './staff-list.shown';

@Module({
  imports: [StaffShownModule],
  controllers: [StaffListController],
  providers: [StaffListService, StaffListShown],
})
export class StaffListModule {}
