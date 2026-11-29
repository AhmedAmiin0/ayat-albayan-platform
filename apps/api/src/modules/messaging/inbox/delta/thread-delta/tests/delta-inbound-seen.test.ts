import { describe, expect, it } from 'vitest';
import type { ThreadMessageRow } from '@/modules/messaging/whatsapp';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { inboundSeen } from '@/modules/messaging/inbox/delta/thread-delta/delta-window';
import type { TeacherScope } from '@/modules/messaging/inbox/teacher-threads/teacher-scope';

const AFTER = '2026-10-02T08:00:00Z';
const row = (over: Partial<ThreadMessageRow>) =>
  messageRow({ direction: 'inbound', read_at: AFTER, created_at: AFTER, ...over });
const scope: TeacherScope = {
  teacherId: 't1',
  teacherName: 'T',
  phones: new Set(),
  ownPhone: null,
};
const teacher = { kind: 'teacher' as const, scope };

describe('inboundSeen', () => {
  it('keeps only the inbound rows', () => {
    const seen = inboundSeen([row({}), row({ direction: 'outbound' })], AFTER, { kind: 'admin' });
    expect(seen.inbound).toHaveLength(1);
  });

  it('news only for an inbound row created after `after`', () => {
    const late = row({ created_at: '2026-10-02T08:00:01Z' });
    expect(inboundSeen([row({})], AFTER, { kind: 'admin' }).news).toBe(false);
    expect(inboundSeen([late], AFTER, { kind: 'admin' }).news).toBe(true);
    expect(inboundSeen([{ ...late, direction: 'outbound' }], AFTER, { kind: 'admin' }).news).toBe(
      false,
    );
  });

  it('unread for an unread inbound row, never for a teacher', () => {
    const unread = row({ read_at: null });
    expect(inboundSeen([unread], AFTER, { kind: 'sales' }).unread).toBe(true);
    expect(inboundSeen([row({})], AFTER, { kind: 'sales' }).unread).toBe(false);
    expect(inboundSeen([unread], AFTER, teacher).unread).toBe(false);
  });
});
