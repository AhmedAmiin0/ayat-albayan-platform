import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { BooksStoreModule } from '@/modules/teaching/student-recordings/lesson-books/store';
import { PageMarksController } from './page-marks.controller';
import { PageMarksRepo } from './page-marks.repo';
import { PageMarksService } from './page-marks.service';

@Module({
  imports: [TeachersModule, BooksStoreModule],
  controllers: [PageMarksController],
  providers: [PageMarksRepo, PageMarksService],
})
export class PageMarksModule {}
