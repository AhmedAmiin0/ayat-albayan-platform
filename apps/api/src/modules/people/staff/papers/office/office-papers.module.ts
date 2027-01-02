import { Module } from '@nestjs/common';
import { StaffPapersPartsModule } from '@/modules/people/staff/papers/parts';
import { OfficePapersService } from './office-papers.service';
import { PaperDecisions } from './paper-decisions';
import { StaffPapersController } from './staff-papers.controller';

@Module({
  imports: [StaffPapersPartsModule],
  controllers: [StaffPapersController],
  providers: [OfficePapersService, PaperDecisions],
})
export class OfficePapersModule {}
