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

  it("reads the contact's first WhatsApp phone", async () => {
    const fake = fakeDb({ contact_identities: [{ data: { external_id: '+966500071703' } }] });
    await expect(new ChatOutRepo(fake.db).phoneOf('c1')).resolves.toBe('+966500071703');
    expect(fake.argsOf('contact_identities', 'limit')).toEqual([1]);
  });
});
