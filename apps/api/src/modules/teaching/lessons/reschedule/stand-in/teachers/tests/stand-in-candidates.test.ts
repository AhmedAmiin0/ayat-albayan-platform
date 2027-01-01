import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSON_ID, STUDENT_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import {
  askedLesson,
  standInRow,
} from '@/modules/teaching/lessons/reschedule/stand-in/asked/asked-lesson.mapper';
import { aLessonRow } from '@/modules/teaching/lessons/reschedule/stand-in/tests/asked-lesson.builder';
import {
  person,
  standInWorld,
  type World,
} from '@/modules/teaching/lessons/reschedule/stand-in/tests/stand-in-world.fakes';

// The lesson: Sunday 4 October 2026, 17:00 to 17:45 in Riyadh (14:00Z), for one girl.
const SAME_HOUR = { starts_at: '2026-10-04T14:15:00+00:00', ends_at: '2026-10-04T15:00:00+00:00' };
const ROW = standInRow(askedLesson(aLessonRow().build()));
const HUDA = person({ id: 'huda', name: 'هدى' });
const AMAL = person({ id: 'amal', name: 'أمل' });
const own = person({ id: TEACHER_ID, name: 'أبرار' });

const ranked = async (world: Partial<World>, row = ROW) =>
  standInWorld({ teachers: [own, HUDA, AMAL], ...world }).candidates.rank(row);
const names = async (world: Partial<World>, row = ROW) =>
  (await ranked(world, row)).map((t) => t.name);

describe('StandInCandidates.rank: who may take one lesson, best first (docs/83 §5.5)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('who taught the girl before comes first, with the counts of that day and week', async () => {
    const lesson = { id: 'l1', teacher_id: 'huda' };
    const sameDay = { starts_at: '2026-10-04T17:00:00Z', ends_at: '2026-10-04T18:00:00Z' };
    const friday = { starts_at: '2026-10-09T17:00:00Z', ends_at: '2026-10-09T18:00:00Z' };
    const items = await ranked({
      lessons: [
        { ...lesson, ...sameDay },
        { ...lesson, id: 'l2', ...friday },
      ],
      taught: [{ student_id: STUDENT_ID, teacher_ids: ['huda', 'gone'] }],
      photos: { huda: 'https://storage.test/huda' },
    });
    const huda = {
      ...{ id: 'huda', name: 'هدى', gender: 'female', avatar_url: 'https://storage.test/huda' },
      ...{ is_regular: false, taught_before: true, over_max: false },
      ...{ lessons_that_day: 1, lessons_that_week: 2, has_login: false },
    };
    const none = { taught_before: false, lessons_that_day: 0, lessons_that_week: 0 };
    const amal = { ...huda, id: 'amal', name: 'أمل', avatar_url: null, ...none };
    expect(items).toEqual([huda, amal]);
  });

  it('never a man for a girl, nor when nobody entered the gender', async () => {
    const teachers = [HUDA, person({ id: 'omar', name: 'عمر', gender: 'male' })];
    const of = (gender: 'male' | null) =>
      standInRow(askedLesson(aLessonRow().ofGender(gender).build()));
    expect(await names({ teachers })).toEqual(['هدى']);
    expect(await names({ teachers }, of(null))).toEqual(['هدى']);
    expect(await names({ teachers }, of('male'))).toEqual(['عمر', 'هدى']);
  });

  it.each<[string, Partial<World>]>([
    ['a lesson', { lessons: [{ id: 'l1', teacher_id: 'huda', ...SAME_HOUR }] }],
    ['days off', { timeOff: [{ teacher_id: 'huda', ...SAME_HOUR }] }],
    [
      'an hour a weekly rule will still make',
      {
        rules: [
          {
            ...{ id: 'r1', teacher_id: 'huda', byday: [0], start_time_local: '17:30' },
            ...{ duration_min: 30, tz: 'Asia/Riyadh', starts_on: '2026-09-01', ends_on: null },
            schedule_rule_students: [],
          },
        ],
      },
    ],
    [
      'other working hours',
      {
        settings: { teachers_always_available: false },
        slots: ['huda', 'amal'].map((teacher_id) => ({
          ...{ teacher_id, weekday: 0, start_time: '16:00:00', tz: 'Asia/Riyadh' },
          end_time: teacher_id === 'huda' ? '17:30:00' : '24:00:00',
        })),
      },
    ],
  ])('leaves out a teacher with %s at that hour', async (_what, world) => {
    expect(await names(world)).toEqual(['أمل']);
  });

  it('a test account is offered for a test student only', async () => {
    const teachers = [HUDA, person({ id: 'trial', name: 'تجربة', isTest: true })];
    const test = standInRow(askedLesson(aLessonRow().of({ is_test: true }).build()));
    expect(await names({ teachers })).toEqual(['هدى']);
    expect(await names({ teachers }, test)).toEqual(['تجربة', 'هدى']);
  });

  it('says who can be told: an account that is there and not switched off', async () => {
    const teachers = [
      person({ id: 'huda', name: 'هدى', isTest: false }),
      person({ id: 'amal', name: 'أمل', isTest: false, disabledAt: '2026-09-01T00:00:00Z' }),
      person({ id: 'sara', name: 'سارة' }),
    ];
    const told = Object.fromEntries((await ranked({ teachers })).map((t) => [t.name, t.has_login]));
    expect(told).toEqual({ هدى: true, أمل: false, سارة: false });
  });

  it('a full teacher is offered with the hint', async () => {
    const teachers = [{ ...HUDA, max_students: 1 }];
    const [huda] = await ranked({ teachers, students: [{ teacher_id: 'huda' }] });
    expect(huda?.over_max).toBe(true);
  });
});

describe('StandInCandidates.propose: one proposal a row', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  const rowNamed = (id: string) => standInRow(askedLesson(aLessonRow().with({ id }).build()));
  const rows = ['a', 'b', 'c'].map(rowNamed);

  it('books nobody twice: the third lesson of one hour has nobody left', async () => {
    const { candidates } = standInWorld({ teachers: [own, HUDA, AMAL] });
    const proposed = await candidates.propose(rows);
    expect([...proposed].map(([id, teacher]) => [id, teacher?.name ?? null])).toEqual([
      ['a', 'أمل'],
      ['b', 'هدى'],
      ['c', null],
    ]);
    expect(proposed.get('a')).toEqual({
      ...{ id: 'amal', name: 'أمل', avatar_url: null, gender: 'female' },
      ...{ is_regular: false, taught_before: false, has_login: false },
    });
  });

  it('asks each table once, and signs the photos of the proposed in one call', async () => {
    const { candidates, trips, photoCalls } = standInWorld({ teachers: [own, HUDA, AMAL] });
    await candidates.propose(rows);
    expect([...trips].sort()).toEqual([
      ...['lessons', 'rpc:taught_teachers', 'schedule_rules', 'students'],
      ...['teacher_time_off', 'teachers'],
    ]);
    expect(photoCalls).toEqual([{ method: 'ofTeachers', ids: ['amal', 'huda'] }]);
  });

  it('reads whole academy weeks, Saturday to Friday, or the counts would be short', async () => {
    const { candidates, argsOf } = standInWorld({ teachers: [own, HUDA] });
    await candidates.propose([
      standInRow(askedLesson(aLessonRow().with({ id: LESSON_ID }).build())),
    ]);
    expect(argsOf('lessons', 'lt')).toEqual(['starts_at', '2026-10-09T21:00:00.000Z']);
    expect(argsOf('lessons', 'gt')).toEqual(['ends_at', '2026-10-02T21:00:00.000Z']);
    expect(argsOf('teachers', 'eq')).toEqual(['status', 'active']);
  });

  it('no row: nothing is read', async () => {
    const { candidates, trips } = standInWorld({ teachers: [HUDA] });
    expect(await candidates.propose([])).toEqual(new Map());
    expect(trips).toEqual([]);
  });
});
