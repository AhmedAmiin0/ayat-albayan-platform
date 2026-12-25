import type { EventOf } from '@ab/shared';
import { ACADEMY_TZ, localDateIn } from '@ab/time';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import { fill } from '@/modules/reporting/report-pdf/render/pdf-text';
import { reportDate } from '@/modules/reporting/report-pdf/report-ready';
import { ReportPaperRepo } from './report-paper.repo';
import type { FailedPaper } from './report-paper.types';
import { reportPaper } from './report-paper.work';

type GivenUp = EventOf<'work_item.failed'>['payload'];

const DAY_MS = 86_400_000;
/** More in a day have one cause, and their bells would push everything else out of the list. */
const NAMED_A_DAY = 5;

/** By the item: the same news twice is one bell, and a retry that fails is a new item. */
const namedBell = ({ item_id: item, subject: reportId }: GivenUp, paper: FailedPaper) => ({
  subject: `report_paper:${reportId}:${String(item)}`,
  title: fill(ar.backgroundJobs.paperTitle, { student: paper.student.name }),
  vars: {
    reason: fill(ar.backgroundJobs.paperReason, { date: reportDate(paper.startsAt, ACADEMY_TZ) }),
  },
  data: { reportId, studentId: paper.student.id },
});

const manyBell = (at: Date) => ({
  subject: `report_papers:${localDateIn(at, 'UTC')}`,
  title: ar.backgroundJobs.papersTitle,
  vars: { reason: ar.backgroundJobs.papersReason },
});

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
    const paper = kind === reportPaper.kind ? await this.repo.whose(reportId) : null;
    if (!paper) return;
    const at = new Date(event.occurred_at);
    const dayBefore = new Date(at.getTime() - DAY_MS);
    const failed = await this.repo.failedSince(dayBefore, NAMED_A_DAY + 1);
    const bell = failed > NAMED_A_DAY ? manyBell(at) : namedBell(event.payload, paper);
    await this.push.notifyAdmins('google_sync_alert', { ...bell, bellOnly: true });
  }
}
