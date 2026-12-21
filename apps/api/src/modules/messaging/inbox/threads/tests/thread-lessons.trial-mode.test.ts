import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import type { PackagesService } from '@/modules/finance/subscriptions/money/packages.service';
import { InboxSettings } from '@/modules/messaging/inbox/inbox.settings';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { upcomingLessons } from '@/modules/messaging/inbox/threads/thread-lessons';
import { toThreadView } from '@/modules/messaging/inbox/threads/threads.mapper';
import { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';
import { callsOf, chainDb } from '@/modules/messaging/reminders/chain-db.fake';

// A trial lesson (its rule's package is 'trial') follows settings.trial_lessons_platform, every
// other lesson settings.meeting_link_auto; a teacher's own meeting_mode wins. Invented data.

const NOW = new Date('2026-10-02T08:00:00Z');
const MEET = 'https://meet.google.com/abc-defg-hij';
const GUARDIAN = 'c0000000-0000-4000-8000-000000000001';
const thread = toThreadView(
  threadRow({ guardian_id: GUARDIAN, guardian_tz: 'Africa/Cairo', teacher_id: null }),
  NOW,
);
const TRIAL_ON = { meeting_link_auto: false, trial_lessons_platform: true };
const TRIAL_OFF = { meeting_link_auto: true, trial_lessons_platform: false };

const lessonRow = (pkg: string | null, mode: string | null = null) => ({
  id: 'l1',
  starts_at: '2026-10-04T14:00:00+00:00',
  ends_at: '2026-10-04T15:00:00+00:00',
  status: 'scheduled',
  meeting_link: MEET,
  rule: pkg === null ? null : { package: pkg },
  teacher: { tz: 'Africa/Cairo', meeting_mode: mode },
  lesson_students: [{ student: { name: 'سهيلة' } }],
});
const dbOf = (data: unknown) => chainDb({ lessons: [{ data }] });
const pick = async (row: ReturnType<typeof lessonRow>, academy: typeof TRIAL_ON) => {
  const [lesson] = await upcomingLessons(dbOf([row]).db, { thread, now: NOW, academy });
  return { link: lesson?.meeting_link, platform: lesson?.platform };
};

describe('upcomingLessons: a trial follows trial_lessons_platform', () => {
  it('trial switch on, meeting_link_auto off: platform, no stored link', async () => {
    expect(await pick(lessonRow('trial'), TRIAL_ON)).toEqual({ link: null, platform: true });
  });

  it('trial switch off, meeting_link_auto on: the trial keeps its Meet link', async () => {
    expect(await pick(lessonRow('trial'), TRIAL_OFF)).toEqual({ link: MEET, platform: undefined });
  });

  it.each([['monthly_8'], [null]] as const)('package %s ignores the trial switch', async (pkg) => {
    expect(await pick(lessonRow(pkg), TRIAL_ON)).toEqual({ link: MEET, platform: undefined });
    expect(await pick(lessonRow(pkg), TRIAL_OFF)).toEqual({ link: null, platform: true });
  });

  it("a teacher's own mode wins over both switches", async () => {
    const onMeet = await pick(lessonRow('trial', 'static'), TRIAL_ON);
    expect(onMeet).toEqual({ link: MEET, platform: undefined });
    const off = { meeting_link_auto: false, trial_lessons_platform: false };
    expect(await pick(lessonRow('trial', 'platform'), off)).toEqual({ link: null, platform: true });
  });

  it("reads each lesson's rule package with the lesson", async () => {
    const { db, log } = dbOf([]);
    await upcomingLessons(db, { thread, now: NOW, academy: TRIAL_ON });
    const select = callsOf(log, 'lessons').find(([op]) => op === 'select')?.[1][0];
    expect(select).toContain('rule:schedule_rules!lessons_rule_id_fkey(package)');
  });
});

describe('ThreadsRepo reads both switches from the inbox settings', () => {
  const repoOf = (data: unknown, academy: typeof TRIAL_ON) => {
    const settings = readerOf(InboxSettings, academy);
    const { db, log } = dbOf(data);
    return { repo: new ThreadsRepo(db, {} as PackagesService, {} as BalanceRepo, settings), log };
  };

  it('lessons: a trial is in our classroom with only the trial switch on', async () => {
    const { repo } = repoOf([lessonRow('trial')], TRIAL_ON);
    expect(await repo.lessons(thread, NOW)).toMatchObject([{ meeting_link: null, platform: true }]);
  });

  it.each([
    ['trial', TRIAL_ON, true],
    ['trial', TRIAL_OFF, false],
    ['monthly_8', TRIAL_ON, false],
    ['monthly_8', TRIAL_OFF, true],
  ] as const)('lessonOnPlatform: package %s, %o: %s', async (pkg, academy, platform) => {
    const data = { rule: { package: pkg }, teacher: { meeting_mode: null } };
    const { repo, log } = repoOf(data, academy);
    expect(await repo.lessonOnPlatform('l1')).toBe(platform);
    const select = callsOf(log, 'lessons').find(([op]) => op === 'select')?.[1][0];
    expect(select).toContain('rule:schedule_rules!lessons_rule_id_fkey(package)');
  });
});
