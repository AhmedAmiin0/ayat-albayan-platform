import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { PageMarksController } from './page-marks.controller';
import { PageMarksRepo } from './page-marks.repo';
import { PageMarksService } from './page-marks.service';

@Module({
  imports: [TeachersModule],
  controllers: [PageMarksController],
  providers: [PageMarksRepo, PageMarksService],
})
export class PageMarksModule {}
