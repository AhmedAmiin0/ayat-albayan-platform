import { Module } from '@nestjs/common';
import { StaffPapersPartsModule } from '@/modules/people/staff/papers/parts';
import { PaperKindsController } from './paper-kinds.controller';
import { PaperKindsService } from './paper-kinds.service';

@Module({
  imports: [StaffPapersPartsModule],
  controllers: [PaperKindsController],
  providers: [PaperKindsService],
})
export class PaperKindsModule {}
