import { describe, expect, it } from 'vitest';
import { channelMessageViewSchema, teacherChannelRowSchema } from '../channel.schemas';

const LESSON = 'b1000000-0000-4000-8000-000000000001';
const base = {
  ...{ id: 'm1', body: 'بدأت الحلقة', sender_role: 'system', sender_name: '' },
  ...{ mine: false, created_at: '2026-12-16T10:00:00.000Z', edited: false, deleted: false },
  ...{ kind: 'card', attachment: null, reply_to: null, read_by_all: false, client_id: null },
};
const started = { type: 'lesson_started', lesson_id: LESSON, ends_at: '2026-12-16T11:00:00.000Z' };

describe('a lesson flow card in the thread as the apps read it', () => {
  it('reads the card, the card kind and the system sender', () => {
    const view = channelMessageViewSchema.parse({ ...base, card: started });
    expect([view.kind, view.sender_role, view.card]).toEqual(['card', 'system', started]);
  });

  it('a card this app does not know, or a broken one, reads as no card', () => {
    const unknown = channelMessageViewSchema.parse({ ...base, card: { type: 'poll', id: 'x' } });
    const broken = channelMessageViewSchema.parse({ ...base, card: { ...started, ends_at: 5 } });
    expect([unknown.card, broken.card]).toEqual([null, null]);
  });

  it('an older API that sends no card field: null', () => {
    expect(channelMessageViewSchema.parse(base).card).toBeNull();
  });

  it('the list preview of a card names the system sender', () => {
    const row = {
      ...{ student_id: 's1', student_name: 'سلمى', student_code: 'AB-0001', unread: 0 },
      last_message: { body: 'بدأت الحلقة', sender_role: 'system', created_at: base.created_at },
    };
    const last = { ...row.last_message, deleted: false };
    const parsed = teacherChannelRowSchema.parse({ ...row, last_message: last });
    expect(parsed.last_message?.sender_role).toBe('system');
  });
});
