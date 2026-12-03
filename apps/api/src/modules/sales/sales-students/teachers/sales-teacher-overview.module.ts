import { Module } from '@nestjs/common';
import { SalesTeacherOverviewController } from './sales-teacher-overview.controller';
import { SalesTeacherOverviewService } from './sales-teacher-overview.service';
import { SalesTeacherOverviewRepo } from './sales-teacher-overview.repo';

@Module({
  controllers: [SalesTeacherOverviewController],
  providers: [SalesTeacherOverviewRepo, SalesTeacherOverviewService],
})
export class SalesTeacherOverviewModule {}
