import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ChatOutRepo } from '@/modules/messaging/whatsapp/chat-out/chat-out.repo';

describe('ChatOutRepo', () => {
  it("queues through the jobs' enqueue: an upsert that ignores a taken dedup key", async () => {
    const fake = fakeDb({ messages: [{ data: [] }] });
    await expect(
      new ChatOutRepo(fake.db).queue({
        phone_e164: '+966500071702',
        direction: 'outbound',
        dedup_key: 'k',
      }),
    ).resolves.toBe(0);
    expect(fake.argsOf('messages', 'upsert')?.[1]).toEqual({
      onConflict: 'dedup_key',
      ignoreDuplicates: true,
    });
  });

  it("asks the database for the contact's address in one call, never a student's number", async () => {
    const fake = fakeDb({
      'rpc:crm_contact_address': [{ data: [{ contact_id: 'c1', external_id: '+966500071703' }] }],
    });
    await expect(new ChatOutRepo(fake.db).phoneOf('c1')).resolves.toBe('+966500071703');
    expect(fake.argsOf('rpc:crm_contact_address', 'rpc')).toEqual([{ p_contact_ids: ['c1'] }]);
    expect(fake.trips).toEqual(['rpc:crm_contact_address']);
  });

  it("no address (only a student's number, or none): null", async () => {
    const fake = fakeDb({
      'rpc:crm_contact_address': [{ data: [{ contact_id: 'c1', external_id: null }] }],
    });
    await expect(new ChatOutRepo(fake.db).phoneOf('c1')).resolves.toBeNull();
    const gone = fakeDb({ 'rpc:crm_contact_address': [{ data: [] }] });
    await expect(new ChatOutRepo(gone.db).phoneOf('c1')).resolves.toBeNull();
  });

  it('reads the window of the line the row leaves from, not any line', async () => {
    const summary = { last_chat_inbound_at: null, last_notifications_inbound_at: 'T1' };
    const fake = fakeDb({ thread_summaries: [{ data: summary }, { data: summary }] });
    const repo = new ChatOutRepo(fake.db);
    await expect(repo.lastInboundAt('+966500071704', 'chat')).resolves.toBeNull();
    await expect(repo.lastInboundAt('+966500071704', 'notifications')).resolves.toBe('T1');
  });
});
