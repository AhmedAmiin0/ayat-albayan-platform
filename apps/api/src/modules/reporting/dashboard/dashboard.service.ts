import { LEAD_STATUSES, LESSON_STATUSES } from '@ab/catalog';
import {
  dashboardResponseSchema,
  dashboardWorkSchema,
  type DashboardResponse,
  type DashboardWork,
  type DateRangeQuery,
} from '@ab/money';
import { Injectable } from '@nestjs/common';
import { asResponse } from '@/common/http/returns';
import { countBy, teacherLoad } from './dashboard.mapper';
import { DashboardQueries } from './dashboard.queries';
import { DashboardSettings } from './dashboard.settings';
import { FinanceService } from './finance/finance.service';
import { rangeWindow } from './range';
import { pendingList, taskList, unpaidList } from './work/work.mapper';
import { WorkQueries } from './work/work.queries';

/** GET /dashboard/summary and /dashboard/work (R-RPT-01, R-RPT-02). */
@Injectable()
export class DashboardService {
  constructor(
    private readonly counts: DashboardQueries,
    private readonly work: WorkQueries,
    private readonly money: FinanceService,
    private readonly settings: DashboardSettings,
  ) {}

  /**
   * The window's `scheduled` lessons, so the count is the set the linked schedule week shows
   * (docs/65 DATA-4); zero unless confirmation is required.
   */
  private async needsConfirmation(scheduled: number): Promise<number> {
    const { lesson_confirmation_required: required } = await this.settings.read();
    return required ? scheduled : 0;
  }

  async summary(range: DateRangeQuery, now = new Date()): Promise<DashboardResponse> {
    const w = rangeWindow(range);
    const [leads, lessons, active, pending, unpaid, tasks, teachers, students] =
      await Promise.all([
        this.counts.leads(w),
        this.counts.lessons(w),
        this.counts.activeStudents(),
        this.work.pendingReports(now),
        this.counts.unpaidSubscriptions(),
        this.counts.openTasks(),
        this.counts.teachers(),
        this.counts.loadStudents(),
      ]);
    const byStatus = countBy(
      LESSON_STATUSES,
      lessons.map((l) => l.status),
    );
    return asResponse(dashboardResponseSchema, {
      range,
      funnel: countBy(
        LEAD_STATUSES,
        leads.map((l) => l.status),
      ),
      active_students: active,
      lessons_by_status: byStatus,
      needs_confirmation: await this.needsConfirmation(byStatus.scheduled),
      pending_reports: pendingList(pending).total,
      unpaid_subscriptions: unpaid,
      open_tasks: tasks,
      teacher_load: teacherLoad({ teachers, lessons, students }),
      finance: await this.money.finance({ range, leads }),
    });
  }

  async queue(now = new Date()): Promise<DashboardWork> {
    const [pending, unpaid, tasks] = await Promise.all([
      this.work.pendingReports(now),
      this.work.unpaid(),
      this.work.openTasks(),
    ]);
    const subjectIds = tasks
      .filter((t) => t.subject_type === 'subscription')
      .map((t) => t.subject_id);
    const subjects = await this.work.taskSubjects([...new Set(subjectIds)]);
    return asResponse(dashboardWorkSchema, {
      pending_reports: pendingList(pending),
      unpaid: unpaidList(unpaid),
      tasks: taskList(tasks, subjects),
    });
  }
}
