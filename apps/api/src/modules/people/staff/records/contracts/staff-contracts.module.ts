import { Module } from '@nestjs/common';
import { StaffShownModule } from '@/modules/people/staff/records/shown';
import { StaffContractsController } from './staff-contracts.controller';
import { StaffContractsService } from './staff-contracts.service';

@Module({
  imports: [StaffShownModule],
  controllers: [StaffContractsController],
  providers: [StaffContractsService],
})
export class StaffContractsModule {}
