import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RenewalMessagesRepo } from '@/modules/finance/stripe/renewals/send';

const MESSAGE = {
  direction: 'outbound',
  phone_e164: '+966550000001',
  dedup_key: 'renewal_link:f1',
} as const;

describe('RenewalMessagesRepo.queue', () => {
  it('one row per key: a key that already stands is left as it is, and nothing is new', async () => {
    const t = fakeDb({ messages: [{ data: [{ id: 'm1' }] }, { data: [] }] });
    const repo = new RenewalMessagesRepo(t.db);
    expect(await repo.queue(MESSAGE)).toBe(1);
    expect(await repo.queue(MESSAGE)).toBe(0);
    expect(t.argsOf('messages', 'upsert')).toEqual([
      MESSAGE,
      { onConflict: 'dedup_key', ignoreDuplicates: true },
    ]);
    expect(t.calls.map((c) => c.method)).not.toContain('update');
  });

  it('a failed write is an error', async () => {
    const t = fakeDb({ messages: [{ error: { code: 'XX000', message: 'boom' } }] });
    await expect(new RenewalMessagesRepo(t.db).queue(MESSAGE)).rejects.toThrow();
  });
});

describe('RenewalMessagesRepo.owners', () => {
  it('who brought the student and who holds the lead of the family', async () => {
    const t = fakeDb({
      students: [{ data: { brought_by: 'p1', guardian_id: 'g1' } }],
      leads: [{ data: [{ assigned_to: 'p2' }, { assigned_to: null }] }],
    });
    expect(await new RenewalMessagesRepo(t.db).owners('s1')).toEqual(['p1', 'p2']);
  });
});
