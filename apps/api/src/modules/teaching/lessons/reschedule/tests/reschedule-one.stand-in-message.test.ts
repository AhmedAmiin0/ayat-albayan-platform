import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  appliedChange,
  fakeStore,
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';

// What a family without the app reads of a stand-in (docs/83 §5.7): today's booking confirmation
// with the teacher in it, never the template of a moved lesson.

const SAME = '2026-10-04T17:00:00+03:00';
const LATER = '2026-10-04T18:00:00+03:00';
const NOW = new Date('2026-10-02T09:00:00Z');

const checker = { check: vi.fn(async () => []) } as unknown as ConflictChecker;
const person = { id: OTHER_TEACHER_ID, meeting_link: null, display_name_ar: 'هدى سمير' };
const teachers = { get: async () => person } as unknown as TeachersRepo;

/** `moved`: the template of a moved lesson is approved and on, so a move would use it. */
async function move(startsAt: string, { standIn, moved }: { standIn?: boolean; moved: boolean }) {
  const s = fakeStore(lessonRow({ status: 'confirmed' }));
  s.family.open = moved;
  const heard = vi.fn(async (_change: ScheduleChange) => undefined);
  s.events.onScheduleChange(heard);
  await new RescheduleOneService(s.store, teachers, checker, aFit()).reschedule({
    lessonId: LESSON_ID,
    body: { scope: 'one', startsAt, teacherId: OTHER_TEACHER_ID },
    actor: ADMIN,
    ...(standIn === undefined ? {} : { standIn }),
  });
  const messages = appliedChange(s.writer)?.messages ?? [];
  const read = messages.map((m) => [m.template_key, m.template_params['2']]);
  return { read, change: heard.mock.calls[0]?.[0] };
}

describe('RescheduleOneService: the family’s message of a stand-in', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    return () => vi.useRealTimers();
  });

  it.each([
    { hour: 'the same hour', startsAt: SAME, moved: true, when: 'الأحد 4 أكتوبر 5:00 م' },
    { hour: 'the same hour', startsAt: SAME, moved: false, when: 'الأحد 4 أكتوبر 5:00 م' },
    { hour: 'another hour', startsAt: LATER, moved: true, when: 'الأحد 4 أكتوبر 6:00 م' },
    { hour: 'another hour', startsAt: LATER, moved: false, when: 'الأحد 4 أكتوبر 6:00 م' },
  ])(
    '$hour: the booking confirmation with the teacher (moved template on: $moved)',
    async ({ startsAt, moved, when }) => {
      const { read, change } = await move(startsAt, { standIn: true, moved });
      expect(read).toEqual([['booking_confirmation_plain', `${when} مع هدى سمير`]]);
      expect(change).not.toHaveProperty('familyNotice');
    },
  );

  it('without the mark (the part off) the message is today’s', async () => {
    const off = await move(SAME, { moved: false });
    expect(off.read).toEqual([['booking_confirmation_plain', 'الأحد 4 أكتوبر 17:00']]);
    expect((await move(SAME, { moved: true })).read).toEqual([]);
    const later = await move(LATER, { moved: true });
    expect(later.read).toEqual([]);
    expect(later.change).toMatchObject({ familyNotice: true });
    expect(later.change).not.toHaveProperty('standInFrom');
  });
});
