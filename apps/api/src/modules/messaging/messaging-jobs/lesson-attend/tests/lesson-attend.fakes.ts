import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
import { RULE_SETTING_KEYS, type RuleSettings } from '@ab/shared';
import { vi } from 'vitest';
import type { PushService, PushTarget } from '@/common/push/push.service';
import { readerOf } from '@/common/settings/settings.fakes';
import type { NotificationPolicy, RulesSnapshot } from '@/modules/messaging/notification-rules';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';
import { LessonAttendDue } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.due';
import { LessonAttendSettings } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.settings';
import { LessonAttendService } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.service';
import type { LessonAttendRepo } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.repo';
import type { AttendLesson } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.types';

// Tests only: LessonAttendService over a fake repo, settings, rules and PushService.

const ruleSettings = (over: Partial<RuleSettings>): RuleSettings => ({
  ...(Object.fromEntries(RULE_SETTING_KEYS.map((k) => [k, SETTING_DEFAULTS[k]])) as RuleSettings),
  ...over,
});

export const snapshotOf = (over: Partial<RuleSettings> = {}): RulesSnapshot => ({
  mode: 'legacy',
  rows: new Map(),
  settings: ruleSettings(over),
});

interface FakeOptions {
  settings?: Partial<AcademySettings>;
  snapshot?: RulesSnapshot | null;
  lessons?: AttendLesson[] | Error;
  /** Lesson to those it took the place of at the same hour. */
  before?: [string, string[]][];
  /** The keys that already have a bell row. */
  told?: string[];
}

export function fakeAttend(o: FakeOptions = {}) {
  const lessons = o.lessons ?? [];
  const upcoming = vi.fn(async () => {
    if (lessons instanceof Error) throw lessons;
    return lessons;
  });
  const snapshot = vi.fn(async () => (o.snapshot === undefined ? snapshotOf() : o.snapshot));
  const notifyProfiles = vi.fn(async (_target: PushTarget) => undefined);
  const told = vi.fn(async (_keys: readonly string[]) => new Set(o.told ?? []));
  const repo = { upcoming, told };
  const sameHour = { before: vi.fn(async (_ids: readonly string[]) => new Map(o.before ?? [])) };
  const service = new LessonAttendService(
    new LessonAttendDue(repo as unknown as LessonAttendRepo, sameHour as unknown as SameHourLesson),
    readerOf(LessonAttendSettings, { lesson_attend_ring_enabled: true, ...o.settings }),
    { snapshot } as unknown as NotificationPolicy,
    { notifyProfiles } as unknown as PushService,
  );
  return { service, upcoming, snapshot, notifyProfiles, sameHour, told };
}
