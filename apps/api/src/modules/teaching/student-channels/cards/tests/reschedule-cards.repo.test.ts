import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RescheduleCardsRepo } from '@/modules/teaching/student-channels/cards/reschedule-cards.repo';

const ID = '00000000-0000-4000-8000-0000000000f7';
const LESSON = '00000000-0000-4000-8000-0000000000d1';

describe('RescheduleCardsRepo', () => {
  it('reads the request with its lesson and moved lesson starts in one trip', async () => {
    const student = (id: string, own: string | null, guardian: string | null) => ({
      student: { id, name: id, profile_id: own, guardian: { profile_id: guardian } },
    });
    const people = [student('s1', null, 'p-mum'), student('s2', 'p-s2', 'p-dad')];
    const lesson = { starts_at: 'L', teacher: { profile_id: 'p-t', tz: 'Asia/Riyadh' }, people };
    const row = { id: ID, lesson_id: LESSON, proposed_starts_at: 'P', created_by: 'p-mum' };
    const f = fakeDb({ lesson_proposals: [{ data: { ...row, lesson, moved: { starts_at: 'M' } } }] });
    const times = await new RescheduleCardsRepo(f.db).request(ID);
    expect(times).toEqual({
      id: ID,
      lessonId: LESSON,
      proposedStartsAt: 'P',
      lessonStartsAt: 'L',
      movedStartsAt: 'M',
      askerStudentIds: ['s1'],
      studentNames: ['s1', 's2'],
      teacher: { profileId: 'p-t', tz: 'Asia/Riyadh' },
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
            created_by: null,
            lesson: { starts_at: 'L', teacher: { profile_id: null, tz: 'UTC' }, people: [] },
            moved: null,
          },
        },
      ],
    });
    const repo = new RescheduleCardsRepo(f.db);
    expect(await repo.request(ID)).toBeNull();
    const later = await repo.request(ID);
    expect([later?.movedStartsAt, later?.askerStudentIds, later?.teacher.profileId]).toEqual([
      null,
      [],
      null,
    ]);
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
