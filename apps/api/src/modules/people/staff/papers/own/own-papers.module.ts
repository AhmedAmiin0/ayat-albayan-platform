import { Module } from '@nestjs/common';
import { StaffPapersPartsModule } from '@/modules/people/staff/papers/parts';
import { MyPapersController } from './my-papers.controller';
import { OwnPapersService } from './own-papers.service';

@Module({
  imports: [StaffPapersPartsModule],
  controllers: [MyPapersController],
  providers: [OwnPapersService],
})
export class OwnPapersModule {}
