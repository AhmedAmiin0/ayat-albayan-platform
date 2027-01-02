import { coverListSchema } from '@ab/shared';
import { aLeaveLesson } from '@ab/shared/testing';
import { NotFoundException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GUARDIAN_ID, STUDENT_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { AskedLessonsRepo } from '@/modules/teaching/lessons/reschedule/stand-in/asked';
import { CoverLists, LeavesRepo } from '@/modules/teaching/lessons/reschedule/stand-in/leaves';
import { aLessonRow } from '@/modules/teaching/lessons/reschedule/stand-in/tests/asked-lesson.builder';
import {
  person,
  standInWorld,
} from '@/modules/teaching/lessons/reschedule/stand-in/tests/stand-in-world.fakes';
import type { LessonViews } from '@/modules/teaching/lessons/store/lesson-views';

const LEAVE = 'e1000000-0000-4000-8000-000000000001';
const HUDA = 'e2000000-0000-4000-8000-000000000001';
const EARLY = 'e3000000-0000-4000-8000-000000000001';
const LATE = 'e3000000-0000-4000-8000-000000000002';
const SECOND_STUDENT = 'e4000000-0000-4000-8000-000000000001';
const AT = { early: '2026-10-04T14:00:00+00:00', late: '2026-10-05T14:00:00+00:00' };
const RPC = 'rpc:leaves_with_open_lessons';

const lesson = (id: string, start: string) =>
  aLessonRow().with({ id }).at(start, start.replace('14:00', '14:45'));
const view = (id: string, start: string) =>
  aLeaveLesson().lesson(id, start, start.replace('14:00', '14:45')).build().lesson;

interface Case {
  open?: string[];
  leave?: { id: string } | null;
  asked?: ReturnType<typeof aLessonRow>[];
}

const BOTH = [lesson(LATE, AT.late), lesson(EARLY, AT.early)];

function setup({ open = [EARLY, LATE], leave = { id: LEAVE }, asked = [] }: Case) {
  const leaves = open.length > 0 ? [{ time_off_id: LEAVE, lesson_ids: open }] : [];
  const world = standInWorld({
    teachers: [person({ id: HUDA, name: 'هدى' })],
    more: {
      [RPC]: [{ data: leaves }],
      lessons: [{ data: asked.map((row) => row.build()) }, { data: [] }],
      teacher_time_off: leaves.length > 0 ? [{ data: [] }] : [{ data: leave }],
    },
  });
  const views = [view(EARLY, AT.early), view(LATE, AT.late)];
  const window = vi.fn(async () => views);
  const service = new CoverLists(
    new LeavesRepo(world.db),
    new AskedLessonsRepo(world.db),
    { window } as unknown as LessonViews,
    world.candidates,
  );
  const list = (now = '2026-10-02T10:00:00Z') => service.of(LEAVE, new Date(now));
  return { ...world, window, list };
}

describe('CoverLists.of: the lessons of one leave, each with a proposal', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('the next lesson first, whole, with who is in it and who is proposed', async () => {
    const both = [{}, { id: SECOND_STUDENT, name: 'مريم', gender: null, program: 'arabic' }];
    const { list, window } = setup({
      asked: [lesson(LATE, AT.late), lesson(EARLY, AT.early).of(...(both as object[]))],
    });
    const cover = await list();
    expect(cover).toMatchObject({ left: 2, next: '2026-10-04T14:00:00.000Z' });
    expect(cover.rows[0]).toEqual({
      students: [
        { id: STUDENT_ID, name: 'سهيلة', gender: 'female', guardian_id: GUARDIAN_ID },
        { id: SECOND_STUDENT, name: 'مريم', gender: null, guardian_id: GUARDIAN_ID },
      ],
      group: null,
      programs: ['quran', 'arabic'],
      lesson: view(EARLY, AT.early),
      asked_time: null,
      teacher_has_login: true,
      started: false,
      days: null,
      way: 'lesson',
      proposed: null,
    });
    expect(cover.rows[1]?.proposed).toMatchObject({ id: HUDA, name: 'هدى', is_regular: false });
    const span = { from: new Date(AT.early), to: new Date(Date.parse(AT.late) + 1) };
    expect(window).toHaveBeenCalledWith({ ...span, teacherId: TEACHER_ID }, 'admin');
    expect(coverListSchema.safeParse(cover).success).toBe(true);
  });

  it('says when the teacher who holds a lesson has no account to be told by', async () => {
    const silent = [{ profile: null }, { profile: { disabled_at: AT.early } }];
    for (const teacher of silent) {
      const { list } = setup({ open: [EARLY], asked: [lesson(EARLY, AT.early).with({ teacher })] });
      expect((await list()).rows[0]?.teacher_has_login).toBe(false);
    }
  });

  it('shows the time the family asked for, as an instant', async () => {
    const asks = lesson(EARLY, AT.early).asks('2026-10-06T14:00:00+00:00');
    const { list } = setup({ open: [EARLY], asked: [asks] });
    expect((await list()).rows[0]?.asked_time).toBe('2026-10-06T14:00:00.000Z');
  });

  it('a lesson decided while the list was read is not on it', async () => {
    const gone = lesson(EARLY, AT.early).status('rescheduled');
    const { list } = setup({ asked: [gone, lesson(LATE, AT.late)] });
    const cover = await list();
    expect([cover.left, cover.next]).toEqual([1, '2026-10-05T14:00:00.000Z']);
    expect(cover.rows.map((row) => row.lesson.id)).toEqual([LATE]);
  });

  it('a lesson that has just begun is on the list, first, and nobody is proposed', async () => {
    const early = '2026-10-04T14:00:00.000Z';
    const before = await setup({ asked: BOTH }).list('2026-10-04T13:59:59.999Z');
    expect(before.rows.map((row) => row.started)).toEqual([false, false]);
    const cover = await setup({ asked: BOTH }).list(early);
    expect(cover).toMatchObject({ server_now: early, left: 2, next: early });
    expect(cover.rows.map((row) => [row.lesson.id, row.started, row.proposed?.id])).toEqual([
      [EARLY, true, undefined],
      [LATE, false, HUDA],
    ]);
  });

  it('asks who could teach only for the lessons still to come', async () => {
    const { list, candidates, trips } = setup({ asked: BOTH });
    const propose = vi.spyOn(candidates, 'propose');
    await list('2026-10-04T14:20:00.000Z');
    expect(propose.mock.calls.map(([rows]) => rows.map((row) => row.id))).toEqual([[LATE]]);
    const ended = setup({ asked: BOTH });
    const cover = await ended.list('2026-10-06T10:00:00.000Z');
    expect(cover.rows.map((row) => [row.started, row.proposed])).toEqual([
      [true, null],
      [true, null],
    ]);
    expect(trips).toContain('teachers');
    expect(ended.trips).toEqual([RPC, 'lessons']);
  });

  it('a leave with nothing left is an empty list; no lesson or teacher is read', async () => {
    const { list, trips, window } = setup({ open: [] });
    expect(await list()).toMatchObject({ left: 0, next: null, rows: [] });
    expect(trips).toEqual([RPC, 'teacher_time_off']);
    expect(window).not.toHaveBeenCalled();
  });

  it('a leave nobody knows, or one deleted meanwhile, is a 404', async () => {
    await expect(setup({ open: [], leave: null }).list()).rejects.toBeInstanceOf(NotFoundException);
  });
});
