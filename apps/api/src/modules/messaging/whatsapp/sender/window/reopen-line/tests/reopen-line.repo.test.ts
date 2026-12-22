import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ReopenLineRepo } from '@/modules/messaging/whatsapp/sender/window/reopen-line/reopen-line.repo';

const PHONE = '+966500000001';
const filters = (calls: { method: string; args: unknown[] }[]) =>
  calls.map((c) => [c.method, ...c.args]);

describe('ReopenLineRepo', () => {
  it('inbounds: both lines of each phone from thread_summaries', async () => {
    const row = {
      phone_e164: PHONE,
      last_chat_inbound_at: null,
      last_notifications_inbound_at: 'x',
    };
    const { db, calls } = fakeDb({ thread_summaries: [{ data: [row] }] });
    const map = await new ReopenLineRepo(db).inbounds([PHONE]);
    expect(map.get(PHONE)).toEqual({
      last_chat_inbound_at: null,
      last_notifications_inbound_at: 'x',
    });
    expect(filters(calls)).toContainEqual(['in', 'phone_e164', [PHONE]]);
  });

  it('inbounds: no phone, no read', async () => {
    const { db, calls } = fakeDb({});
    await expect(new ReopenLineRepo(db).inbounds([])).resolves.toEqual(new Map());
    expect(calls).toEqual([]);
  });

  it('teacherWaiting: a queued held text of the phone written by a teacher', async () => {
    const { db, calls } = fakeDb({ messages: [{ data: [{ id: 'm1' }] }] });
    await expect(new ReopenLineRepo(db).teacherWaiting(PHONE)).resolves.toBe(true);
    const f = filters(calls);
    expect(f).toContainEqual(['eq', 'error_code', 'awaiting_reply']);
    expect(f).toContainEqual(['eq', 'status', 'queued']);
    expect(f).toContainEqual(['not', 'sent_by_teacher_id', 'is', null]);
  });
});
