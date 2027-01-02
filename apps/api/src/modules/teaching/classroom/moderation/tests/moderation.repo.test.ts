import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { ModerationRepo, principalColumns, principalOf, ROOM_FLAG_COLUMNS } from '@/modules/teaching/classroom/moderation/moderation.repo';
import { RecordingRepo } from '@/modules/teaching/classroom/recordings/recording.repo';

const setup = (results: Record<string, FakeResult[]>) => {
  const f = fakeDb(results);
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  return { ...f, audit, q: new ModerationRepo(f.db, audit as unknown as AuditService) };
};
const target = { identity: 'guest-0123456789ab', role: 'guest', name: 'سهيلة' };

describe('principals', () => {
  it('map to exactly one of user_id / join_link_id', () => {
    expect(principalColumns({ userId: 'u' })).toEqual({ user_id: 'u', join_link_id: null });
    expect(principalColumns({ joinLinkId: 'l' })).toEqual({ user_id: null, join_link_id: 'l' });
  });

  it('come back from a participant row (the link wins; none when both are gone)', () => {
    expect(principalOf({ user_id: null, join_link_id: 'l' })).toEqual({ joinLinkId: 'l' });
    expect(principalOf({ user_id: 'u', join_link_id: null })).toEqual({ userId: 'u' });
    expect(principalOf({ user_id: null, join_link_id: null })).toBeNull();
  });
});

describe('ModerationQueries', () => {
  it('isBlocked looks up this lesson and this principal', async () => {
    const { q, calls } = setup({ classroom_blocks: [{ data: [{ id: 'b' }] }, { data: [] }] });
    expect(await q.isBlocked('L', { joinLinkId: 'l' })).toBe(true);
    expect(await q.isBlocked('L', { userId: 'u' })).toBe(false);
    const eqs = calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toEqual([['lesson_id', 'L'], ['join_link_id', 'l'], ['lesson_id', 'L'], ['user_id', 'u']]);
  });

  it('block inserts once and audits; a second block of the same principal is not an error', async () => {
    const { q, argsOf, audit } = setup({ classroom_blocks: [{ error: { code: '23505', message: 'duplicate' } }] });
    await q.block({ lessonId: 'L', principal: { userId: 'u' }, blockedBy: 'a', target });
    expect(argsOf('classroom_blocks', 'insert')?.[0]).toEqual({ lesson_id: 'L', blocked_by: 'a', user_id: 'u', join_link_id: null });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ actorId: 'a', entity: 'lessons', entityId: 'L', action: 'participant_removed' }));
  });

  it('block surfaces other database errors (and audits nothing)', async () => {
    const { q, audit } = setup({ classroom_blocks: [{ error: { code: '42501', message: 'denied' } }] });
    await expect(q.block({ lessonId: 'L', principal: { userId: 'u' }, blockedBy: 'a', target })).rejects.toThrow();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('roomFlags reads the rule package, the lesson link and the teacher mode in one query', async () => {
    const row = { meeting_link: 'https://meet.google.com/x', rule: { package: 'trial' }, teacher: { meeting_mode: 'static' } };
    const { q, argsOf } = setup({ lessons: [{ data: row }] });
    expect(await q.roomFlags('L')).toEqual({ trial: true, pkg: 'trial', mode: 'static', link: 'https://meet.google.com/x' });
    expect(argsOf('lessons', 'eq')).toEqual(['id', 'L']);
    expect(argsOf('lessons', 'select')?.[0]).toBe(ROOM_FLAG_COLUMNS);
  });

  it('roomFlags: no rule is no trial, an unknown mode follows the academy, no row is none', async () => {
    const other = { meeting_link: null, rule: { package: 'p8' }, teacher: { meeting_mode: 'zoom' } };
    const bare = { meeting_link: null, rule: null, teacher: { meeting_mode: null } };
    const { q } = setup({ lessons: [{ data: other }, { data: bare }, { data: null }] });
    const none = { trial: false, pkg: null, mode: null, link: null };
    expect(await q.roomFlags('L')).toEqual({ ...none, pkg: 'p8' });
    expect(await q.roomFlags('L')).toEqual(none);
    expect(await q.roomFlags('L')).toEqual(none);
  });

  it('participant matches lesson and identity together', async () => {
    const { q, argsOf } = setup({ classroom_participants: [{ data: null }] });
    expect(await q.participant('L', 'guest-x')).toBeNull();
    expect(argsOf('classroom_participants', 'match')?.[0]).toEqual({ lesson_id: 'L', identity: 'guest-x' });
  });
});

describe('RecordingQueries', () => {
  it('claim returns the new id, or null when a recording is already running (unique index)', async () => {
    const f = fakeDb({ lesson_recordings: [{ data: { id: 'R1' } }, { error: { code: '23505', message: 'dup' } }] });
    const q = new RecordingRepo(f.db);
    const input = { target: { kind: 'lesson' as const, id: 'L' }, filePath: 'lessons/L/x.mp3', startedAt: '2026-10-05T16:00:00.000Z' };
    expect(await q.claim(input)).toBe('R1');
    expect(await q.claim(input)).toBeNull();
  });

  it('finishByEgress only touches a running row of that egress (replays are no-ops)', async () => {
    const f = fakeDb({ lesson_recordings: [{}] });
    await new RecordingRepo(f.db).finishByEgress('EG', { status: 'done', endedAt: 't' });
    expect(f.argsOf('lesson_recordings', 'update')?.[0]).toEqual({ status: 'done', ended_at: 't', error: null });
    const eqs = f.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toEqual([['egress_id', 'EG'], ['status', 'recording']]);
  });
});

describe('ModerationRepo.roomLessons: the lesson and who reached its room', () => {
  it('reads the lesson and its people in one batched pass each', async () => {
    const lesson = { id: 'l1', ends_at: 'E', status: 'scheduled', room_ended_at: null };
    const teacher = { user_id: 'p-t', join_link_id: null, left_at: null, link: null };
    const { q, trips } = setup({
      lessons: [{ data: [lesson] }],
      classroom_participants: [{ data: [{ lesson_id: 'l1', role: 'teacher', ...teacher }] }],
    });
    const inside = [{ role: 'teacher', link: null }];
    const entered = [{ user_id: 'p-t', join_link_id: null, student_id: null }];
    expect(await q.roomLessons(['l1'])).toEqual([{ ...lesson, inside, entered }]);
    expect(trips.toSorted()).toEqual(['classroom_participants', 'lessons']);
  });
});
