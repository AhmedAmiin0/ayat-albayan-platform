import { Module } from '@nestjs/common';
import { StaffShownModule } from '@/modules/people/staff/records/shown';
import { StaffMeController } from './staff-me.controller';
import { StaffMeService } from './staff-me.service';

@Module({
  imports: [StaffShownModule],
  controllers: [StaffMeController],
  providers: [StaffMeService],
})
export class StaffMeModule {}
