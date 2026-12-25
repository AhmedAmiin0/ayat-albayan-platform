import type { EventOf } from '@ab/shared';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import { fill } from '@/modules/reporting/report-pdf/render/pdf-text';
import { ReportPaperRepo } from './report-paper.repo';
import { reportPaper } from './report-paper.work';

/** To the hour: the same news twice is one bell, a retry that fails later rings again. */
const hourOf = (at: string): string => new Date(at).toISOString().slice(0, 13);

/**
 * work_item.failed of a report's paper → an admin bell that names the student and opens their
 * report history, where the PDF is asked for again: no list shows the reports without one.
 */
@Injectable()
export class PaperBellListener implements OnModuleInit {
  constructor(
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(ReportPaperRepo) private readonly repo: ReportPaperRepo,
    @Inject(PushService) private readonly push: PushService,
  ) {}

  onModuleInit(): void {
    this.listeners.register({ 'work_item.failed': (e) => this.tell(e) });
  }

  private async tell(event: EventOf<'work_item.failed'>): Promise<void> {
    const { kind, subject: reportId } = event.payload;
    const student = kind === reportPaper.kind ? await this.repo.whose(reportId) : null;
    if (!student) return;
    await this.push.notifyAdmins('google_sync_alert', {
      subject: `report_paper:${reportId}:${hourOf(event.occurred_at)}`,
      title: ar.backgroundJobs.paperTitle,
      vars: { reason: fill(ar.backgroundJobs.paperReason, { student: student.name }) },
      data: { reportId, studentId: student.id },
      bellOnly: true,
    });
  }
}
