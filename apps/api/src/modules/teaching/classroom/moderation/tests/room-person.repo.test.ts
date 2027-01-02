import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import type { Db } from '@/common/db/db.module';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RoomPersonRepo } from '@/modules/teaching/classroom/moderation/room-person.repo';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';
import { fakeSameHour } from '@/modules/teaching/lesson-links/same-hour/testing/same-hour.fakes';

const personsOf = (db: Db, before: string[] = []) => {
  const sameHour = { ...fakeSameHour(), linkedBefore: async () => before };
  return new RoomPersonRepo(db, sameHour as unknown as SameHourLesson);
};
const DUPLICATE = { status: 409, body: { message: 'duplicate' } };
const FAILED = { status: 500, body: 'db error XX000: boom' };
const KICKED = [{ userId: 'u1' }];

describe('RoomPersonRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ classroom_participants: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(personsOf(db).identitiesOf('l1', KICKED))).toEqual(DUPLICATE);
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ classroom_participants: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(personsOf(db).identitiesOf('l1', KICKED))).toEqual(FAILED);
  });
});

describe('RoomPersonRepo.principalsOf: a removal after a stand-in was given', () => {
  const sent = { id: 'sent', student_id: null, sent_for_student_id: 's1' };
  const own = { id: 'own', student_id: 's1', sent_for_student_id: null };
  const other = { id: 'other', student_id: 's2', sent_for_student_id: null };
  const students = [
    { student_id: 's1', student: { guardian_id: 'g1' } },
    { student_id: 's2', student: { guardian_id: 'g2' } },
  ];
  const removed = async (links: object[], joinLinkId: string) => {
    const { db } = fakeDb({
      lesson_join_links: [{ data: links }],
      lesson_students: [{ data: students }],
    });
    const persons = personsOf(db, ['l0']);
    return (await persons.principalsOf('l1', { joinLinkId })).map((p) => Object.values(p)[0]);
  };

  it.each([
    ['the link of the first lesson came first', [sent, own, other]],
    ['the own row came first', [own, sent, other]],
  ])('keeps out by every way in, whichever they used: %s', async (_name, links) => {
    expect(new Set(await removed(links, 'sent'))).toEqual(new Set(['sent', 'own']));
    expect(new Set(await removed(links, 'own'))).toEqual(new Set(['sent', 'own']));
  });
});
