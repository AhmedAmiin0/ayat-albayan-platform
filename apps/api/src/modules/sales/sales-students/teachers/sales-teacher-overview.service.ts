import type { SalesTeacherOverview } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { overviewWindow, toTeacherOverview } from './sales-teacher-overview.mapper';
import { SalesTeacherOverviewRepo } from './sales-teacher-overview.repo';

@Injectable()
export class SalesTeacherOverviewService {
  constructor(private readonly queries: SalesTeacherOverviewRepo) {}

  async overview(teacherId: string, now = new Date()): Promise<SalesTeacherOverview> {
    if (!(await this.queries.exists(teacherId))) throw notFound('teacher_not_found');
    const [rules, lessons] = await Promise.all([
      this.queries.rules(teacherId),
      this.queries.lessons(teacherId, overviewWindow(now)),
    ]);
    return toTeacherOverview({ rules, lessons }, now);
  }
}
