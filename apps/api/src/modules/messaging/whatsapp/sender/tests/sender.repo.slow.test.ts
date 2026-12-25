import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';

// The chat and main lanes never read a slow-lane row, nor does their idle probe wake for one.
const NOW = new Date('2026-12-25T08:00:00Z');

describe('chat and main leave slow rows out', () => {
  it('due() reads no slow row', async () => {
    const fake = fakeDb({ messages: [{ data: [] }] });
    await new SenderRepo(fake.db).due({ keys: [], now: NOW, limit: 50 });
    expect(fake.argsOf('messages', 'is')).toEqual(['send_lane', null]);
  });

  it('the idle probe does not wake for a slow row', async () => {
    const fake = fakeDb({ messages: [{ data: [] }] });
    await new SenderRepo(fake.db).anyDue(NOW, 'main');
    expect(fake.argsOf('messages', 'is')).toEqual(['send_lane', null]);
  });
});
