import { lessonParams, type TemplateButton } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import type { PackagesService } from '@/modules/finance/subscriptions/money/packages.service';
import { InboxSettings } from '@/modules/messaging/inbox/inbox.settings';
import { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';
import { callsOf, chainDb } from '@/modules/messaging/reminders/chain-db.fake';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { upcomingLessons } from '@/modules/messaging/inbox/threads/thread-lessons';
import { toThreadView } from '@/modules/messaging/inbox/threads/threads.mapper';

const NOW = new Date('2026-10-02T08:00:00Z');
const row = { id: 'l1', starts_at: '2026-10-04T14:00:00+00:00', ends_at: '2026-10-04T15:00:00+00:00', status: 'scheduled', meeting_link: null, teacher: { tz: 'Africa/Cairo' } };
const both = (auto: boolean) => ({ meeting_link_auto: auto, trial_lessons_platform: auto });
const view = (over: Parameters<typeof threadRow>[0]) => toThreadView(threadRow(over), NOW);

describe('upcomingLessons (template composer, rule 6; the reply note’s actions)', () => {
  it('a guardian: open lessons of their children only, named, in the guardian’s tz, with status and end', async () => {
    const students = [{ student: { name: 'سهيلة' } }, { student: null }];
    const { db, log } = chainDb({ lessons: [{ data: [{ ...row, lesson_students: students }] }] });
    const thread = view({ guardian_id: 'c0000000-0000-4000-8000-000000000001', guardian_tz: 'Europe/London', teacher_id: null });
    expect(await upcomingLessons(db, { thread, now: NOW, academy: both(false) })).toEqual([
      { id: 'l1', starts_at: row.starts_at, meeting_link: null, student_names: ['سهيلة'], tz: 'Europe/London', status: 'scheduled', ends_at: row.ends_at },
    ]);
    expect(callsOf(log, 'lessons')).toEqual(
      expect.arrayContaining([
        ['eq', ['lesson_students.student.guardian_id', 'c0000000-0000-4000-8000-000000000001']],
        ['in', ['status', ['scheduled', 'confirmed']]],
        ['gt', ['starts_at', NOW.toISOString()]],
      ]),
    );
  });

  it('a teacher: their lessons in their own tz', async () => {
    const { db, log } = chainDb({ lessons: [{ data: [{ ...row, lesson_students: [{ student: { name: 'ياسين' } }] }] }] });
    const thread = view({ guardian_id: null, teacher_id: 'd0000000-0000-4000-8000-000000000001' });
    expect(await upcomingLessons(db, { thread, now: NOW, academy: both(false) })).toMatchObject([{ student_names: ['ياسين'], tz: 'Africa/Cairo' }]);
    expect(callsOf(log, 'lessons')).toContainEqual(['eq', ['teacher_id', 'd0000000-0000-4000-8000-000000000001']]);
  });

  it('teacher mode: a guardian thread lists only the signed-in teacher’s lessons', async () => {
    const { db, log } = chainDb({ lessons: [{ data: [] }] });
    const thread = view({ guardian_id: 'c0000000-0000-4000-8000-000000000001', teacher_id: null });
    await upcomingLessons(db, { thread, now: NOW, teacherId: 't-me', academy: both(false) });
    expect(callsOf(log, 'lessons')).toEqual(
      expect.arrayContaining([
        ['eq', ['lesson_students.student.guardian_id', 'c0000000-0000-4000-8000-000000000001']],
        ['eq', ['teacher_id', 't-me']],
      ]),
    );
  });

  it('a lead or an unknown number has no lessons (nothing is read)', async () => {
    const { db, log } = chainDb();
    expect(
      await upcomingLessons(db, {
        thread: view({ guardian_id: null, teacher_id: null }),
        now: NOW,
        academy: both(false),
      }),
    ).toEqual([]);
    expect(log).toHaveLength(0);
  });
});

const MEET = 'https://meet.google.com/abc-defg-hij';
const MEET_BUTTON: TemplateButton = { type: 'url', url: 'https://meet.google.com/{{1}}' };
const MEET_TEMPLATE = { params: ['student_name'], buttons: [MEET_BUTTON] };
const GUARDIAN = 'c0000000-0000-4000-8000-000000000001';

describe('upcomingLessons: a lesson in our classroom gives a hand-picked `_meet` template no Meet code', () => {
  const thread = view({ guardian_id: GUARDIAN, guardian_tz: 'Africa/Cairo', teacher_id: null });
  const dbWith = (meetingMode: string | null) => {
    const teacher = { tz: 'Africa/Cairo', meeting_mode: meetingMode };
    const data = [{ ...row, meeting_link: MEET, teacher, lesson_students: [{ student: { name: 'سهيلة' } }] }];
    return chainDb({ lessons: [{ data }] }).db;
  };
  const picked = async (meetingMode: string | null, auto: boolean) =>
    upcomingLessons(dbWith(meetingMode), { thread, now: NOW, academy: both(auto) });

  it.each([
    ['platform', false],
    [null, true],
  ] as const)('mode %s, academy default %s: no stored link, so no button code', async (mode, auto) => {
    const lessons = await picked(mode, auto);
    expect(lessons.map((l) => l.meeting_link)).toEqual([null]);
    expect(lessons.map((l) => lessonParams(MEET_TEMPLATE, l))).toEqual([{ '1': 'سهيلة' }]);
  });

  it.each([
    ['static', true],
    [null, false],
  ] as const)('mode %s, academy default %s: the stored link and its Meet code, unchanged', async (mode, auto) => {
    const lessons = await picked(mode, auto);
    expect(lessons.map((l) => l.meeting_link)).toEqual([MEET]);
    expect(lessons.map((l) => lessonParams(MEET_TEMPLATE, l))).toEqual([{ '1': 'سهيلة', button: 'abc-defg-hij' }]);
  });

  it.each([
    ['platform', false, true],
    [null, true, true],
    ['static', true, undefined],
    [null, false, undefined],
  ] as const)('mode %s, academy default %s: marked as held in our classroom: %s', async (mode, auto, platform) => {
    expect((await picked(mode, auto)).map((l) => l.platform)).toEqual([platform]);
  });

  it('ThreadsRepo.lessons decides by settings.meeting_link_auto', async () => {
    const repo = (auto: boolean) => {
      const settings = readerOf(InboxSettings, both(auto));
      return new ThreadsRepo(dbWith(null), {} as PackagesService, {} as BalanceRepo, settings);
    };
    expect((await repo(true).lessons(thread, NOW)).map((l) => l.meeting_link)).toEqual([null]);
    expect((await repo(false).lessons(thread, NOW)).map((l) => l.meeting_link)).toEqual([MEET]);
  });
});

describe('ThreadsRepo.lessonOnPlatform: the send refuses a meeting button for such a lesson', () => {
  const repoWith = (data: unknown, auto: boolean) => {
    const settings = readerOf(InboxSettings, both(auto));
    const { db, log } = chainDb({ lessons: [{ data }] });
    return { repo: new ThreadsRepo(db, {} as PackagesService, {} as BalanceRepo, settings), log };
  };
  const mode = (meeting_mode: string | null) => ({ teacher: { meeting_mode } });

  it.each([
    ['platform', false, true],
    [null, true, true],
    ['static', true, false],
    [null, false, false],
  ] as const)('mode %s, academy default %s: %s', async (m, auto, platform) => {
    expect(await repoWith(mode(m), auto).repo.lessonOnPlatform('l1')).toBe(platform);
  });

  it('an unknown lesson is not; the lesson is read by id', async () => {
    const { repo, log } = repoWith(null, true);
    expect(await repo.lessonOnPlatform('l9')).toBe(false);
    expect(callsOf(log, 'lessons')).toContainEqual(['eq', ['id', 'l9']]);
  });
});
