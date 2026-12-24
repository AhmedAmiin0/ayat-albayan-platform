import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import { ar } from '@/common/infra/i18n/server-text';
import type { PushService } from '@/common/push/push.service';
import { GivenUpWorkListener } from '@/modules/platform/health/jobs/given-up/given-up-work.listener';

const REPORT = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const failed = (kind: string, occurredAt = '2026-12-24T23:59:00.000Z') => ({
  id: '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f',
  occurred_at: occurredAt,
  kind: 'work_item.failed' as const,
  payload: { item_id: 42, kind, subject: REPORT },
});

function boot() {
  const listeners = new EventListeners();
  const notifyAdmins = vi.fn<PushService['notifyAdmins']>(async () => undefined);
  const push = { notifyAdmins } as unknown as PushService;
  new GivenUpWorkListener(listeners, push).onModuleInit();
  return { deliver: listeners.handlers()['work_item.failed'], notifyAdmins };
}

describe('GivenUpWorkListener: one admin bell a day and kind of work given up', () => {
  it('a report’s paper: in words an admin knows, with what to press; the bell only', async () => {
    const t = boot();
    await t.deliver(failed('report.paper'));
    expect(t.notifyAdmins).toHaveBeenCalledExactlyOnceWith('google_sync_alert', {
      subject: 'work_given_up:2026-12-24:report.paper',
      title: ar.backgroundJobs.papersTitle,
      vars: { reason: ar.backgroundJobs.papersReason },
      bellOnly: true,
    });
    expect(ar.backgroundJobs.papersReason).toContain(ar.reports.retryPdf);
  });

  it('a kind without words of its own: the general text, which names the kind', async () => {
    const t = boot();
    await t.deliver(failed('probe.first'));
    const event = t.notifyAdmins.mock.calls[0]?.[1];
    expect(event?.title).toBe(ar.backgroundJobs.givenUpTitle);
    expect(event?.vars.reason).toContain('probe.first');
  });

  it('the same day and kind have one subject (one bell), another day a new one', async () => {
    const t = boot();
    await t.deliver(failed('report.paper', '2026-12-24T01:00:00.000Z'));
    await t.deliver(failed('report.paper', '2026-12-24T09:00:00.000Z'));
    await t.deliver(failed('report.paper', '2026-12-25T00:00:00.000Z'));
    const subjects = t.notifyAdmins.mock.calls.map(([, event]) => event.subject);
    expect(new Set(subjects).size).toBe(2);
  });

  it('never tells whose report it was: the bell carries no id', async () => {
    const t = boot();
    await t.deliver(failed('report.paper'));
    expect(JSON.stringify(t.notifyAdmins.mock.calls)).not.toContain(REPORT);
  });
});
