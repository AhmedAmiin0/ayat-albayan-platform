import { Module } from '@nestjs/common';
import { StaffShownModule } from '@/modules/people/staff/records/shown';
import { StaffImportController } from './staff-import.controller';
import { StaffImportService } from './staff-import.service';

@Module({
  imports: [StaffShownModule],
  controllers: [StaffImportController],
  providers: [StaffImportService],
})
export class StaffImportModule {}
