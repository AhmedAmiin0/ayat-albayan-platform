import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { SLOW_BATCH, SlowRepo } from '@/modules/messaging/whatsapp/sender/drain/slow.repo';

const NOW = new Date('2026-12-25T08:00:00Z');

describe('SlowRepo', () => {
  it('the idle probe is one read of queued slow rows (messages_slow_due_idx), one row', async () => {
    const fake = fakeDb({ messages: [{ data: [] }] });
    await expect(new SlowRepo(fake.db).waiting(NOW)).resolves.toBe(false);
    expect(fake.trips).toEqual(['messages']);
    const eqs = fake.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toEqual(
      expect.arrayContaining([
        ['status', 'queued'],
        ['send_lane', 'slow'],
      ]),
    );
    expect(fake.argsOf('messages', 'limit')).toEqual([1]);
  });

  it('reads at most its batch, approved templates or texts, never a calls row', async () => {
    const fake = fakeDb({ messages: [{ data: [] }] });
    await new SlowRepo(fake.db).due({ keys: ['booking_confirmation'], now: NOW });
    const ors = fake.calls.filter((c) => c.method === 'or').map((c) => c.args[0]);
    expect(ors).toContain('template_key.is.null,template_key.in.(booking_confirmation)');
    expect(ors).toContain('line.is.null,line.neq.calls');
    expect(fake.argsOf('messages', 'limit')).toEqual([SLOW_BATCH]);
    expect(SLOW_BATCH).toBe(5);
  });
});
