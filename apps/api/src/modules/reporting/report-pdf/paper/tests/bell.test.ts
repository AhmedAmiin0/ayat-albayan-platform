import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import type { WorkQueue } from '@/common/jobs/work';
import type { PushService } from '@/common/push/push.service';
import { PaperBellListener } from '@/modules/reporting/report-pdf/paper/paper-bell.listener';
import type { ReportPaperRepo } from '@/modules/reporting/report-pdf/paper/report-paper.repo';
import { reportPaper } from '@/modules/reporting/report-pdf/paper/report-paper.work';

const REPORT = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const STUDENT = { id: '3f1c2a5e-8b7d-4c1e-9a2b-1d2e3f4a5b6c', name: 'سلمى $& عادل' };
/** Half past one at night on the 25th in Riyadh. */
const PAPER = { student: STUDENT, startsAt: new Date('2026-12-24T22:30:00Z') };

const failed = (kind: string, item = 42, at = '2026-12-24T09:05:00+00:00') => ({
  id: '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f',
  occurred_at: at,
  kind: 'work_item.failed' as const,
  payload: { item_id: item, kind, subject: REPORT },
});

function boot({ paper = PAPER, today = 1 }: { paper?: typeof PAPER | null; today?: number } = {}) {
  const listeners = new EventListeners();
  const whose = vi.fn<ReportPaperRepo['whose']>(() => Promise.resolve(paper));
  const failedSince = vi.fn<WorkQueue['failedSince']>(() => Promise.resolve(today));
  const notifyAdmins = vi.fn<PushService['notifyAdmins']>(() => Promise.resolve());
  const repo = { whose } as unknown as ReportPaperRepo;
  const work = { failedSince } as unknown as WorkQueue;
  const push = { notifyAdmins } as unknown as PushService;
  new PaperBellListener(listeners, repo, work, push).onModuleInit();
  const subjects = () => new Set(notifyAdmins.mock.calls.map(([, event]) => event.subject));
  const deliver = listeners.handlers()['work_item.failed'];
  return { deliver, whose, failedSince, notifyAdmins, subjects };
}

describe('PaperBellListener: a report whose PDF was given up', () => {
  it('names the student and the lesson, opens their reports, and rings no phone', async () => {
    const t = boot();
    await t.deliver(failed('report.paper'));
    expect(t.whose).toHaveBeenCalledWith(REPORT);
    const { paperTitle, paperReason } = ar.backgroundJobs;
    expect(t.notifyAdmins).toHaveBeenCalledExactlyOnceWith('google_sync_alert', {
      subject: `report_paper:${REPORT}:42`,
      title: paperTitle.split('{student}').join(STUDENT.name),
      vars: { reason: paperReason.split('{date}').join('25/12/2026') },
      data: { reportId: REPORT, studentId: STUDENT.id },
      bellOnly: true,
    });
  });

  it('the text says what to press, and first: a phone shows only the start of it', () => {
    const { paperTitle, paperReason } = ar.backgroundJobs;
    expect(paperTitle).toContain('{student}');
    for (const word of ['{date}', ar.reports.retryPdf]) expect(paperReason).toContain(word);
    expect(paperReason.slice(0, 50)).toContain(ar.reports.history);
  });

  it('the same news twice is one bell; a retry that fails minutes later rings again', async () => {
    const t = boot();
    await t.deliver(failed('report.paper'));
    await t.deliver(failed('report.paper'));
    expect(t.subjects().size).toBe(1);
    await t.deliver(failed('report.paper', 43, '2026-12-24T09:12:00+00:00'));
    expect(t.subjects().size).toBe(2);
  });

  it('many in a day have one cause: one shared bell, which opens one of them', async () => {
    const t = boot({ today: 6 });
    await t.deliver(failed('report.paper', 47));
    const from = new Date('2026-12-23T09:05:00Z');
    expect(t.failedSince).toHaveBeenCalledWith(reportPaper, { from, upTo: 6 });
    expect(t.notifyAdmins).toHaveBeenLastCalledWith('google_sync_alert', {
      subject: 'report_papers:2026-12-24T09',
      title: ar.backgroundJobs.papersTitle,
      vars: { reason: ar.backgroundJobs.papersReason },
      data: { reportId: REPORT, studentId: STUDENT.id },
      bellOnly: true,
    });
  });

  it('the shared bell rings once an hour, so a repair that did not hold is heard of', async () => {
    const t = boot({ today: 6 });
    await t.deliver(failed('report.paper', 47));
    await t.deliver(failed('report.paper', 48, '2026-12-24T09:59:00+00:00'));
    expect(t.subjects().size).toBe(1);
    await t.deliver(failed('report.paper', 49, '2026-12-24T12:01:00+00:00'));
    expect(t.subjects().size).toBe(2);
  });

  it('up to five in a day are still named', async () => {
    const t = boot({ today: 5 });
    await t.deliver(failed('report.paper'));
    expect([...t.subjects()]).toEqual([`report_paper:${REPORT}:42`]);
  });

  it('a report that has its PDF, was asked for again, or is gone rings nobody', async () => {
    const t = boot({ paper: null, today: 6 });
    await t.deliver(failed('report.paper'));
    expect(t.notifyAdmins).not.toHaveBeenCalled();
  });

  it('leaves every other kind of work alone', async () => {
    const t = boot();
    await t.deliver(failed('probe.first'));
    expect(t.whose).not.toHaveBeenCalled();
    expect(t.notifyAdmins).not.toHaveBeenCalled();
  });

  it.each(['whose', 'failedSince'] as const)(
    '%s cannot be read: an error, so the news is delivered again',
    async (read) => {
      const t = boot();
      t[read].mockRejectedValueOnce(new Error('db away'));
      await expect(t.deliver(failed('report.paper'))).rejects.toThrow('db away');
      expect(t.notifyAdmins).not.toHaveBeenCalled();
    },
  );
});
