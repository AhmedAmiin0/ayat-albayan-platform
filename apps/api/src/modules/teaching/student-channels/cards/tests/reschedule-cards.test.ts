import { describe, expect, it } from 'vitest';
import { ar } from '@/common/infra/i18n/server-text';
import {
  answerCardPost,
  requestCardPost,
} from '@/modules/teaching/student-channels/cards/reschedule-cards';

const TIMES = {
  id: '00000000-0000-4000-8000-0000000000f7',
  lessonId: '00000000-0000-4000-8000-0000000000d1',
  proposedStartsAt: '2026-10-05 15:00:00+00',
  lessonStartsAt: '2026-10-04 14:00:00+00',
  movedStartsAt: null,
};

describe('reschedule cards: ids and instants only, a plain fallback text', () => {
  it('the request card names the asked start as a UTC instant', () => {
    const post = requestCardPost(TIMES);
    expect(post.card).toMatchObject({ proposed_starts_at: '2026-10-05T15:00:00.000Z' });
    expect(post.body).toBe(ar.studentChannel.rescheduleCards.request);
  });

  it('the answer text says accepted or declined', () => {
    const text = ar.studentChannel.rescheduleCards;
    expect([answerCardPost(TIMES, true).body, answerCardPost(TIMES, false).body]).toEqual([
      text.accepted,
      text.declined,
    ]);
  });

  it('never carries a name or a phone', () => {
    const keys = Object.keys(answerCardPost(TIMES, true).card).sort();
    expect(keys).toEqual(['accepted', 'lesson_id', 'request_id', 'starts_at', 'type']);
  });
});
