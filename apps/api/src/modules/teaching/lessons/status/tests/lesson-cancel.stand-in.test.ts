import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import { readerOf } from '@/common/settings/settings.fakes';
import { fakeCorrection } from '@/modules/teaching/lessons/auto-held/auto-held.fakes';
import {
  ADMIN,
  fakeStore,
  LESSON_ID,
  OTHER_TEACHER_ID,
  RULE_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { LessonCancelService } from '@/modules/teaching/lessons/status/lesson-cancel.service';
import type { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import { ruleRow } from '@/modules/teaching/scheduling/scheduling.fakes';

const NOW = new Date('2026-10-04T10:00:00Z');
const open = (id: string, starts_at: string, standInFor: string | null = null) => ({
  id,
  status: 'scheduled' as const,
  starts_at,
  teacher_id: standInFor ? OTHER_TEACHER_ID : TEACHER_ID,
  stand_in_for: standInFor,
});
const OWN = open(LESSON_ID, '2026-10-04T14:00:00+00:00');
const FIRST = open('b1', '2026-10-06T14:00:00+00:00', TEACHER_ID);
const LATER = open('b2', '2026-10-11T14:00:00+00:00', TEACHER_ID);
const THIS_MORNING = open('b0', '2026-10-04T06:00:00+00:00', TEACHER_ID);
/** Another teacher of before the part, who stands in for nobody. */
const GUEST = { ...open('g1', '2026-10-05T14:00:00+00:00'), teacher_id: 'guest' };

const toldOf = (lessonId: string): ScheduleChange => ({
  kind: 'lesson_cancelled',
  lessonId,
  actorId: ADMIN.id,
  audience: 'teacher',
});

function setup(lessons: readonly object[]) {
  const deps = fakeStore();
  deps.queries.openOfRule.mockResolvedValue(lessons);
  const settings = readerOf(LessonsSettings, { late_cancel_hours: null });
  const { correction } = fakeCorrection(deps.store, settings);
  const rules = { rule: vi.fn().mockResolvedValue(ruleRow()) } as unknown as ScheduleRepo;
  const heard: ScheduleChange[] = [];
  deps.events.onScheduleChange(async (change) => void heard.push(change));
  return { heard, service: new LessonCancelService(deps.store, rules, settings, correction) };
}
type Service = LessonCancelService;

/** The two ways to end a series. */
const WAYS: [string, (service: Service) => Promise<string[]>][] = [
  [
    'the whole series',
    (s) => s.cancelRule({ ruleId: RULE_ID, body: { by: 'admin', reason: 'انسحب' }, actor: ADMIN }),
  ],
  [
    'this lesson and the later ones',
    (s) => {
      const body = { scope: 'rule', by: 'admin', reason: 'انسحب' } as const;
      return s.cancel({ lessonId: LESSON_ID, body, actor: ADMIN });
    },
  ],
];

describe.each(WAYS)('ending a series, %s: who hears it (docs/81 §5.7)', (_name, end) => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  it('the stand-in once, for the first of the lessons, and nobody else', async () => {
    const { service, heard } = setup([OWN, GUEST, LATER, FIRST]);
    await end(service);
    expect(heard).toEqual([toldOf('b1')]);
  });

  it('nobody while nobody stands in, as before', async () => {
    const { service, heard } = setup([OWN, GUEST]);
    await end(service);
    expect(heard).toEqual([]);
  });

  it('a lesson that has started is no news: the first one still to come is told', async () => {
    const { service, heard } = setup([THIS_MORNING, FIRST]);
    await end(service);
    expect(heard).toEqual([toldOf('b1')]);
  });
});
