import { describe, expect, it, vi } from 'vitest';
import { job, world } from './at-send.fakes';

describe('AtSend: rows without an origin', () => {
  it("ask nobody: today's path", async () => {
    const w = world();
    const ask = vi.spyOn(w.owners, 'ask');
    await expect(w.atSend.check(job({}))).resolves.toBeNull();
    expect(ask).not.toHaveBeenCalled();
    expect(w.marketing.open).not.toHaveBeenCalled();
  });

  it.each([
    'lesson_reminder_24h',
    'booking_confirmation',
    'report_ready',
    'renewal_due',
    'account_code',
  ])('%s never asks the stop list, even for a stopped person', async (template_key) => {
    const w = world({ allowed: false });
    await expect(w.atSend.check(job({ template_key, lesson: null }))).resolves.toBeNull();
    expect(w.marketing.open).not.toHaveBeenCalled();
  });

  it('a follow-up to a stopped person is dropped as stale', async () => {
    const w = world({ allowed: false });
    const lead = {
      name: null,
      status: 'no_reply' as const,
      follow_up_paused: false,
      last_inbound_at: null,
      created_at: '2026-12-01T00:00:00Z',
    };
    const out = await w.atSend.check(
      job({ template_key: 'follow_up_slots', lead_id: 'l1', lead, lesson: null }),
    );
    expect(out).toBe('stale');
    expect(w.queries.expire).toHaveBeenCalledWith(expect.any(String), {
      code: 'stale',
      text: 'marketing stopped',
    });
  });

  it('an unreadable stop list throws: the worker leaves the follow-up queued for the next pass', async () => {
    const w = world();
    w.marketing.open.mockRejectedValue(new Error('down'));
    const lead = {
      name: null,
      status: 'no_reply' as const,
      follow_up_paused: false,
      last_inbound_at: null,
      created_at: '2026-12-01T00:00:00Z',
    };
    await expect(
      w.atSend.check(job({ template_key: 'follow_up_slots', lead_id: 'l1', lead })),
    ).rejects.toThrow('down');
    expect(w.queries.expire).not.toHaveBeenCalled();
  });
});
