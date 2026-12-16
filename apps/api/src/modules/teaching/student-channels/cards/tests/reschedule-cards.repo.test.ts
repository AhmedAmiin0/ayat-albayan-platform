import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RescheduleCardsRepo } from '@/modules/teaching/student-channels/cards/reschedule-cards.repo';

const ID = '00000000-0000-4000-8000-0000000000f7';
const LESSON = '00000000-0000-4000-8000-0000000000d1';

describe('RescheduleCardsRepo', () => {
  it('reads the request with its lesson and moved lesson starts in one trip', async () => {
    const row = {
      id: ID,
      lesson_id: LESSON,
      proposed_starts_at: 'P',
      lesson: { starts_at: 'L' },
      moved: { starts_at: 'M' },
    };
    const f = fakeDb({ lesson_proposals: [{ data: row }] });
    const times = await new RescheduleCardsRepo(f.db).request(ID);
    expect(times).toEqual({
      id: ID,
      lessonId: LESSON,
      proposedStartsAt: 'P',
      lessonStartsAt: 'L',
      movedStartsAt: 'M',
    });
    expect(f.trips).toEqual(['lesson_proposals']);
    expect(String(f.argsOf('lesson_proposals', 'select')?.[0])).toContain(
      'lesson_proposals_new_lesson_id_fkey',
    );
  });

  it('answers null for a gone request, and no moved start before the move', async () => {
    const f = fakeDb({
      lesson_proposals: [
        { data: null },
        {
          data: {
            id: ID,
            lesson_id: LESSON,
            proposed_starts_at: 'P',
            lesson: { starts_at: 'L' },
            moved: null,
          },
        },
      ],
    });
    const repo = new RescheduleCardsRepo(f.db);
    expect(await repo.request(ID)).toBeNull();
    expect((await repo.request(ID))?.movedStartsAt).toBeNull();
  });

  it('finds a posted card by request and type, one row at most', async () => {
    const f = fakeDb({ channel_messages: [{ data: [{ id: 'm1' }] }, { data: [] }] });
    const repo = new RescheduleCardsRepo(f.db);
    expect(await repo.posted({ requestId: ID, type: 'reschedule_answer' })).toBe(true);
    expect(await repo.posted({ requestId: ID, type: 'reschedule_answer' })).toBe(false);
    const filters = f.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(filters.slice(0, 3)).toEqual([
      ['kind', 'card'],
      ['card->>request_id', ID],
      ['card->>type', 'reschedule_answer'],
    ]);
    expect(f.argsOf('channel_messages', 'limit')).toEqual([1]);
  });

  it('throws a database error', async () => {
    const f = fakeDb({ channel_messages: [{ error: { message: 'boom' } }] });
    await expect(
      new RescheduleCardsRepo(f.db).posted({ requestId: ID, type: 'reschedule_request' }),
    ).rejects.toThrow();
  });
});
