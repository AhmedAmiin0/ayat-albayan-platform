import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import type { PushService } from '@/common/push/push.service';
import { PaperBellListener } from '@/modules/reporting/report-pdf/paper/paper-bell.listener';
import type { ReportPaperRepo } from '@/modules/reporting/report-pdf/paper/report-paper.repo';

const REPORT = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const STUDENT = { id: '3f1c2a5e-8b7d-4c1e-9a2b-1d2e3f4a5b6c', name: 'سلمى $& عادل' };

const failed = (kind: string, at = '2026-12-24T09:59:00+00:00') => ({
  id: '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f',
  occurred_at: at,
  kind: 'work_item.failed' as const,
  payload: { item_id: 42, kind, subject: REPORT },
});

function boot(student: typeof STUDENT | null = STUDENT) {
  const listeners = new EventListeners();
  const whose = vi.fn<ReportPaperRepo['whose']>(() => Promise.resolve(student));
  const notifyAdmins = vi.fn<PushService['notifyAdmins']>(() => Promise.resolve());
  const repo = { whose } as unknown as ReportPaperRepo;
  const push = { notifyAdmins } as unknown as PushService;
  new PaperBellListener(listeners, repo, push).onModuleInit();
  const subjects = () => notifyAdmins.mock.calls.map(([, event]) => event.subject);
  return { deliver: listeners.handlers()['work_item.failed'], whose, notifyAdmins, subjects };
}

describe('PaperBellListener: a report whose PDF was given up', () => {
  it('names the student and what to press, opens their reports, and rings no phone', async () => {
    const t = boot();
    await t.deliver(failed('report.paper'));
    expect(t.whose).toHaveBeenCalledWith(REPORT);
    expect(t.notifyAdmins).toHaveBeenCalledExactlyOnceWith('google_sync_alert', {
      subject: `report_paper:${REPORT}:2026-12-24T09`,
      title: ar.backgroundJobs.paperTitle,
      vars: { reason: ar.backgroundJobs.paperReason.split('{student}').join(STUDENT.name) },
      data: { reportId: REPORT, studentId: STUDENT.id },
      bellOnly: true,
    });
    for (const word of ['{student}', ar.reports.history, ar.reports.retryPdf]) {
      expect(ar.backgroundJobs.paperReason).toContain(word);
    }
  });

  it('the same news twice is one bell; a retry that fails later rings again', async () => {
    const t = boot();
    await t.deliver(failed('report.paper'));
    await t.deliver(failed('report.paper'));
    await t.deliver(failed('report.paper', '2026-12-24T11:05:00+00:00'));
    expect(new Set(t.subjects()).size).toBe(2);
  });

  it('a report that has its PDF, was asked for again, or is gone rings nobody', async () => {
    const t = boot(null);
    await t.deliver(failed('report.paper'));
    expect(t.notifyAdmins).not.toHaveBeenCalled();
  });

  it('leaves every other kind of work alone', async () => {
    const t = boot();
    await t.deliver(failed('probe.first'));
    expect(t.whose).not.toHaveBeenCalled();
    expect(t.notifyAdmins).not.toHaveBeenCalled();
  });

  it('a report that cannot be read is an error, so the news is delivered again', async () => {
    const t = boot();
    t.whose.mockRejectedValueOnce(new Error('db away'));
    await expect(t.deliver(failed('report.paper'))).rejects.toThrow('db away');
  });
});
