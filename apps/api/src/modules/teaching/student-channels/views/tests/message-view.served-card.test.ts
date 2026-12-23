import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { messageRow } from '@/modules/teaching/student-channels/channel.fakes';
import { toMessageView } from '@/modules/teaching/student-channels/views/message-view';

// The installed apps (staff 0.9.0 and 0.10.0, family 1.0.x and 1.1.0) read lesson_ended with this
// strict schema: one field more and the whole card is dropped.
const installedEnded = z.strictObject({
  type: z.literal('lesson_ended'),
  lesson_id: z.uuid(),
  starts_at: z.string().optional(),
  minutes: z.int().min(0),
});

const LESSON = 'b1000000-0000-4000-8000-000000000001';
const AT = '2026-12-22T10:00:00.000Z';
const ctx = { me: 'p-t1', names: new Map<string, string>() };
const viewOf = (card: object) =>
  toMessageView(messageRow({ sender_profile_id: null, sender_role: 'system', kind: 'card', card }), ctx);

describe('a card in the thread view stays readable by the installed apps', () => {
  it('lesson_ended goes out without ended_at (the stored card keeps it)', () => {
    const stored = { type: 'lesson_ended', lesson_id: LESSON, starts_at: AT, minutes: 9, ended_at: AT };
    const { card } = viewOf(stored);
    expect(card).toEqual({ type: 'lesson_ended', lesson_id: LESSON, starts_at: AT, minutes: 9 });
    expect(installedEnded.safeParse(card).success).toBe(true);
  });

  it('a card without the new field goes out as stored', () => {
    const stored = { type: 'lesson_ended', lesson_id: LESSON, minutes: 45 };
    expect(viewOf(stored).card).toEqual(stored);
    const started = { type: 'lesson_started', lesson_id: LESSON, starts_at: AT, ends_at: AT };
    expect(viewOf(started).card).toEqual(started);
  });
});
