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
  it('the general text names the kind; the bell only', async () => {
    const t = boot();
    await t.deliver(failed('probe.first'));
    expect(t.notifyAdmins).toHaveBeenCalledExactlyOnceWith('google_sync_alert', {
      subject: 'work_given_up:2026-12-24:probe.first',
      title: ar.backgroundJobs.givenUpTitle,
      vars: { reason: ar.backgroundJobs.givenUpReason.replace('{kind}', 'probe.first') },
      bellOnly: true,
    });
  });

  it('the text says whom to tell about what, and first: a phone shows only the start of it', () => {
    const start = ar.backgroundJobs.givenUpReason.slice(0, 40);
    for (const word of ['أبلغ المسؤول التقني', '{kind}']) expect(start).toContain(word);
  });

  it('a report’s paper is told by its own module, which names the student', async () => {
    const t = boot();
    await t.deliver(failed('report.paper'));
    expect(t.notifyAdmins).not.toHaveBeenCalled();
  });

  it('the same day and kind have one subject (one bell), another day a new one', async () => {
    const t = boot();
    await t.deliver(failed('probe.first', '2026-12-24T01:00:00.000Z'));
    await t.deliver(failed('probe.first', '2026-12-24T09:00:00.000Z'));
    await t.deliver(failed('probe.first', '2026-12-25T00:00:00.000Z'));
    const subjects = t.notifyAdmins.mock.calls.map(([, event]) => event.subject);
    expect(new Set(subjects).size).toBe(2);
  });

  it('carries no id: only the module of the kind knows whom it is about', async () => {
    const t = boot();
    await t.deliver(failed('probe.first'));
    expect(JSON.stringify(t.notifyAdmins.mock.calls)).not.toContain(REPORT);
  });
});
