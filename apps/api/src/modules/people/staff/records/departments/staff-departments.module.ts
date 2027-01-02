import { Module } from '@nestjs/common';
import { StaffShownModule } from '@/modules/people/staff/records/shown';
import { DepartmentsController } from './departments.controller';
import { StaffDepartmentsService } from './staff-departments.service';

@Module({
  imports: [StaffShownModule],
  controllers: [DepartmentsController],
  providers: [StaffDepartmentsService],
})
export class StaffDepartmentsModule {}
