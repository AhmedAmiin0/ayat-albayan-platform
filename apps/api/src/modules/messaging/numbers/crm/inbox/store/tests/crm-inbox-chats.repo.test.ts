import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmInboxRepo } from '@/modules/messaging/numbers/crm/inbox/store';

const M1 = 'e0000000-0000-4000-8000-0000000000e1';
const M2 = 'e0000000-0000-4000-8000-0000000000e2';
const chat = (phone: string, id: string) => ({
  phone_e164: phone,
  display_name: null,
  last_body: null,
  last_direction: 'inbound',
  last_media_mime: null,
  last_template_key: null,
  last_message_id: id,
});

describe('CrmInboxRepo.chats: the last message row', () => {
  it('reads every last message by id in one read: its payload and whether it was deleted', async () => {
    const f = fakeDb({
      v_threads: [{ data: [chat('+966500000001', M1), chat('+966500000002', M2)] }],
      messages: [
        {
          data: [
            { id: M1, interactive_payload: { type: 'unsupported' }, deleted_at: null },
            { id: M2, interactive_payload: null, deleted_at: '2026-12-18T10:00:00.000Z' },
          ],
        },
      ],
    });
    const found = await new CrmInboxRepo(f.db).chats(['+966500000001', '+966500000002']);
    expect(found.get('+966500000001')).toMatchObject({
      last_payload: { type: 'unsupported' },
      last_deleted: false,
    });
    expect(found.get('+966500000002')).toMatchObject({ last_payload: null, last_deleted: true });
    expect(found.get('+966500000001')).not.toHaveProperty('last_message_id');
    expect(f.argsOf('messages', 'select')).toEqual(['id, interactive_payload, deleted_at']);
    expect(f.argsOf('messages', 'in')).toEqual(['id', [M1, M2]]);
    expect(f.trips).toEqual(['v_threads', 'messages']);
  });

  it('a last message that is gone reads as plain', async () => {
    const f = fakeDb({
      v_threads: [{ data: [chat('+966500000001', M1)] }],
      messages: [{ data: [] }],
    });
    const found = await new CrmInboxRepo(f.db).chats(['+966500000001']);
    expect(found.get('+966500000001')).toMatchObject({ last_payload: null, last_deleted: false });
  });
});
