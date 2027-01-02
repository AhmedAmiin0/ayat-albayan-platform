import { cancelRequestSchema, rescheduleRequestSchema } from '@ab/schedule';
import { aLeaveLesson } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../../core/http';
import {
  coverListQuery,
  leaveCancelBody,
  leaveLessonMutations,
  leavesWithLessonsQuery,
  otherTimeBody,
  standInBody,
  standInStaleKeys,
  standInTeachersQuery,
  timeOffStaleKeys,
  touchedLessonsQuery,
} from '..';

const ID = 'a1000000-0000-4000-8000-000000000001';
const AT = '2027-01-20T14:00:00.000Z';
const LEAVE = 'a1000000-0000-4000-8000-000000000002';
const { lesson, proposed } = aLeaveLesson().build();
const seen = { expectedStartsAt: lesson.starts_at, timeOffId: LEAVE };
const answering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { request, call: callWith({ request }) };
};

describe("the bodies of a decision: today's reschedule and cancel of one lesson", () => {
  it('a stand-in keeps the start, changes the teacher and says what the sender saw', () => {
    const body = standInBody({ lesson, teacherId: ID, timeOffId: LEAVE });
    expect(body).toEqual({ scope: 'one', startsAt: lesson.starts_at, teacherId: ID, ...seen });
    expect(rescheduleRequestSchema.safeParse(body).success).toBe(true);
  });

  it('another time keeps the teacher unless one is named', () => {
    const move = { lesson, startsAt: AT, timeOffId: LEAVE };
    expect(otherTimeBody(move)).toEqual({ scope: 'one', startsAt: AT, ...seen });
    expect(otherTimeBody({ ...move, teacherId: ID })).toMatchObject({ teacherId: ID });
    expect(rescheduleRequestSchema.safeParse(otherTimeBody(move)).success).toBe(true);
  });

  it('a cancel is the teacher’s, so it never counts for the student', () => {
    const reason = 'تعذّر عقد الحلقة';
    const body = leaveCancelBody({ lesson, reason, timeOffId: LEAVE });
    expect(body).toEqual({ scope: 'one', by: 'teacher', reason, ...seen });
    expect(cancelRequestSchema.safeParse(body).success).toBe(true);
  });
});

describe('leaveLessonMutations', () => {
  it('saves each choice on its route', async () => {
    const { call, request } = answering(null);
    const writes = leaveLessonMutations(call);
    const teacherId = proposed?.id ?? ID;
    const asks = {
      stand_in: { lesson, teacherId, timeOffId: LEAVE },
      move: { lesson, startsAt: AT, timeOffId: LEAVE },
      cancel: { lesson, reason: 'x', timeOffId: LEAVE },
    };
    await Promise.allSettled([
      writes.stand_in.mutationFn(asks.stand_in),
      writes.move.mutationFn(asks.move),
      writes.cancel.mutationFn(asks.cancel),
      writes.keep.mutationFn({ lesson, timeOffId: LEAVE }),
    ]);
    const root = `/lessons/${lesson.id}`;
    const sent = request.mock.calls.map((args: unknown[]) => args[0]);
    expect(sent).toEqual([
      expect.objectContaining({ path: `${root}/reschedule`, body: standInBody(asks.stand_in) }),
      expect.objectContaining({ path: `${root}/reschedule`, body: otherTimeBody(asks.move) }),
      expect.objectContaining({ path: `${root}/cancel`, body: leaveCancelBody(asks.cancel) }),
      expect.objectContaining({
        path: `${root}/keep-in-leave`,
        body: { time_off_id: LEAVE, expected_starts_at: lesson.starts_at },
      }),
    ]);
  });

  it('refreshes what the live event refreshes', () => {
    const event = { kind: 'lesson.stand_in_set', payload: { lesson_id: ID } };
    const stale = leaveLessonMutations(answering(null).call).stand_in.staleKeys();
    expect(stale).toEqual(standInStaleKeys(event));
    expect(stale).toContainEqual(['lessons']);
  });
});

describe('the reads', () => {
  const { call } = answering({});

  it('reads the cover list of a leave', async () => {
    const list = { server_now: AT, left: 1, next: AT, rows: [aLeaveLesson().build()] };
    const client = answering(list);
    const options = coverListQuery(client.call, { kind: 'leave', timeOffId: ID });
    await expect(options.queryFn()).resolves.toEqual(list);
    expect(client.request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/lessons/in-leave/${ID}` }),
    );
  });

  it('every lesson read is stale after a decision', () => {
    const reads = [
      leavesWithLessonsQuery(call),
      coverListQuery(call, { kind: 'leave', timeOffId: ID }),
      standInTeachersQuery(call, ID),
    ];
    expect(reads.map(({ queryKey }) => queryKey[0])).toEqual(['lessons', 'lessons', 'lessons']);
  });

  it('asks which lessons a day off touches', async () => {
    const client = answering({ server_now: AT, lessons: [], later: 2, stand_ins: 1 });
    const span = { id: ID, from: AT, to: '2027-01-21T14:00:00.000Z' };
    await expect(touchedLessonsQuery(client.call, span).queryFn()).resolves.toMatchObject({
      later: 2,
    });
    expect(client.request).toHaveBeenCalledWith(
      expect.objectContaining({
        path: expect.stringContaining(`/teachers/${ID}/time-off/touched?`),
      }),
    );
  });

  it('a write to the days off reaches what they touch and the leaves with open lessons', () => {
    const under = (key: readonly unknown[], prefix: readonly unknown[]) =>
      prefix.every((part, at) => key[at] === part);
    const reads = [
      ['teachers', ID, 'time-off'],
      touchedLessonsQuery(call, { id: ID, from: AT, to: AT }).queryKey,
      leavesWithLessonsQuery(call).queryKey,
      coverListQuery(call, { kind: 'leave', timeOffId: ID }).queryKey,
    ];
    const stale = timeOffStaleKeys(ID);
    expect(reads.map((key) => stale.some((prefix) => under(key, prefix)))).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(timeOffStaleKeys(AT).some((prefix) => under(reads[1] ?? [], prefix))).toBe(false);
  });

  it('another event refreshes nothing', () => {
    expect(standInStaleKeys({ kind: 'lesson_ring.updated', payload: {} })).toEqual([]);
    expect(standInStaleKeys(null)).toEqual([]);
  });
});
