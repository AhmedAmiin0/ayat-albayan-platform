import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { WordMarksController } from './word-marks.controller';
import { WordMarksRepo } from './word-marks.repo';
import { WordMarksService } from './word-marks.service';

@Module({
  imports: [TeachersModule],
  controllers: [WordMarksController],
  providers: [WordMarksRepo, WordMarksService],
})
export class WordMarksModule {}
