import { describe, expect, it, vi } from 'vitest';
import { ar } from '@/common/infra/i18n/server-text';
import type { PushService } from '@/common/push/push.service';
import { GivenUpAlerts } from '@/modules/platform/health/jobs/given-up/given-up-alerts';
import type { GivenUpRepo } from '@/modules/platform/health/jobs/given-up/given-up.repo';
import type { GivenUpEvent } from '@/modules/platform/health/jobs/given-up/given-up.types';

const NOW = new Date('2026-11-23T10:00:00Z');
const STARTED = 'events_given_up:2026-11-23:lesson_room.started';
const MERGED = 'events_given_up:2026-11-23:contact.merged';

const parked = (kind: string, parked_at: string): GivenUpEvent => ({ kind, parked_at });
const started = (time: string) => parked('lesson_room.started', `2026-11-23T${time}+00:00`);

function setup(events: GivenUpEvent[]) {
  const parkedSince = vi.fn<GivenUpRepo['parkedSince']>().mockResolvedValue(events);
  const notifyAdmins = vi.fn<PushService['notifyAdmins']>().mockResolvedValue(undefined);
  const alerts = new GivenUpAlerts(
    { parkedSince } as unknown as GivenUpRepo,
    { notifyAdmins } as unknown as PushService,
  );
  const subjects = () => notifyAdmins.mock.calls.map(([, event]) => event.subject).sort();
  return { alerts, parkedSince, notifyAdmins, subjects };
}

describe('GivenUpAlerts (one admin bell per kind of event given up and day)', () => {
  it('nothing given up: no bell', async () => {
    const t = setup([]);
    await t.alerts.check(NOW);
    expect(t.notifyAdmins).not.toHaveBeenCalled();
  });

  it('several of one kind and day raise one bell that names the kind, on the bell only', async () => {
    const t = setup([started('09:30:00'), started('09:00:00'), started('08:00:00')]);
    await t.alerts.check(NOW);
    expect(t.notifyAdmins.mock.calls).toEqual([
      [
        'google_sync_alert',
        {
          subject: STARTED,
          title: ar.backgroundJobs.givenUpTitle,
          vars: {
            reason: ar.backgroundJobs.givenUpReason.replace('{kind}', 'lesson_room.started'),
          },
          bellOnly: true,
        },
      ],
    ]);
    expect(t.notifyAdmins.mock.calls[0]?.[1].vars.reason).toContain('lesson_room.started');
  });

  it('a second kind given up later that day has a bell of its own, the first stays as it was', async () => {
    const t = setup([started('09:00:00')]);
    await t.alerts.check(NOW);
    const first = t.notifyAdmins.mock.calls[0];
    t.notifyAdmins.mockClear();
    t.parkedSince.mockResolvedValue([
      parked('contact.merged', '2026-11-23T15:00:00+00:00'),
      started('09:00:00'),
    ]);
    await t.alerts.check(new Date('2026-11-23T15:10:00Z'));
    expect(t.subjects()).toEqual([MERGED, STARTED]);
    expect(t.notifyAdmins.mock.calls).toContainEqual(first);
  });

  it('looks back to the start of yesterday, UTC', async () => {
    const t = setup([]);
    await t.alerts.check(NOW);
    expect(t.parkedSince.mock.calls).toEqual([[new Date('2026-11-22T00:00:00Z')]]);
  });

  it('just before and just after midnight are two days, so two bells', async () => {
    const t = setup([
      parked('lesson_room.started', '2026-11-23T00:00:00.5+00:00'),
      parked('lesson_room.started', '2026-11-22T23:59:59.999999+00:00'),
    ]);
    await t.alerts.check(NOW);
    expect(t.subjects()).toEqual(['events_given_up:2026-11-22:lesson_room.started', STARTED]);
  });

  it('a second look uses the same subject, so the bell is not written twice', async () => {
    const t = setup([started('09:00:00')]);
    await t.alerts.check(NOW);
    await t.alerts.check(new Date('2026-11-24T10:00:00Z'));
    expect(t.subjects()).toEqual([STARTED, STARTED]);
  });

  it('a failed read rejects, so the job shows as failing', async () => {
    const t = setup([]);
    t.parkedSince.mockRejectedValue(new Error('db down'));
    await expect(t.alerts.check(NOW)).rejects.toThrow('db down');
  });
});
