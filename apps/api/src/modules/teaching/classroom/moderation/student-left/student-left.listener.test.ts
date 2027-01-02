import { describe, expect, it, vi } from 'vitest';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';
import type { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { RoomPersonRepo } from '@/modules/teaching/classroom/moderation/room-person.repo';
import { fakeSameHour } from '@/modules/teaching/lesson-links/same-hour/testing/same-hour.fakes';
import { StudentLeftListener } from '@/modules/teaching/classroom/moderation/student-left';

const LEFT = { firstLessonId: 'l1', studentId: 's2' };
const links = [
  { id: 'own', student_id: 's2', sent_for_student_id: null },
  { id: 'sent', student_id: null, sent_for_student_id: 's2' },
  { id: 'other', student_id: 's1', sent_for_student_id: null },
  { id: 'copied', student_id: null, sent_for_student_id: null },
];
const login = (guardian: string) => ({ guardian_id: guardian, guardian: { profile_id: 'u2' } });

function setup(stays: string, configured = true) {
  const fake = fakeDb({
    lesson_join_links: [{ data: links }],
    lesson_students: [{ data: [{ student_id: 's1', student: { guardian_id: stays } }] }],
    students: [{ data: login('g2') }],
    classroom_participants: [{ data: [{ identity: 'guest-1' }] }],
  });
  const livekit = { configured, revokeAndRemove: vi.fn(async () => undefined) };
  const events = new LessonEvents();
  const sameHour = fakeSameHour();
  const persons = new RoomPersonRepo(fake.db, sameHour as unknown as SameHourLesson);
  new StudentLeftListener(events, persons, livekit as unknown as LivekitApi).onModuleInit();
  return { events, livekit, fake, sameHour };
}

describe('a student taken off a lesson leaves its room (R-SCH-13)', () => {
  it('every way in of theirs is disconnected, and only from the lesson that can be open', async () => {
    const { events, livekit, fake } = setup('g1');
    await events.studentLeft(LEFT);
    expect(livekit.revokeAndRemove.mock.calls).toEqual([
      [{ room: 'lesson-l1', identity: 'guest-1' }],
    ]);
    expect(fake.argsOf('classroom_participants', 'or')).toEqual([
      'join_link_id.in.(own,sent),user_id.in.(u2)',
    ]);
  });

  it('a brother or sister stays: the parent who watches them stays too', async () => {
    const { events, fake } = setup('g2');
    await events.studentLeft(LEFT);
    expect(fake.argsOf('classroom_participants', 'or')).toEqual(['join_link_id.in.(own,sent)']);
  });

  it('a link sent for the lesson before the stand-in’s is a way in too', async () => {
    const { events, fake, sameHour } = setup('g1');
    sameHour.linkedBefore.mockResolvedValue(['l0', 'l00']);
    await events.studentLeft(LEFT);
    expect(sameHour.linkedBefore).toHaveBeenCalledWith('l1');
    expect(fake.argsOf('lesson_join_links', 'in')).toEqual(['lesson_id', ['l1', 'l0', 'l00']]);
    expect(fake.argsOf('classroom_participants', 'eq')).toEqual(['lesson_id', 'l1']);
  });

  it('without a classroom server there is nobody to disconnect', async () => {
    const { events, fake } = setup('g1', false);
    await events.studentLeft(LEFT);
    expect(fake.trips).toEqual([]);
  });
});
