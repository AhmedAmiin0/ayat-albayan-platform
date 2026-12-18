import { BOOK_TOPIC } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { BOOK_ID, GUARDIAN, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { aBookClassroom } from '../../testing/book-classroom';

const book = { id: BOOK_ID, version: VERSION };

describe('book on the room channel', () => {
  it("the student and the guardian follow the teacher's book, page and rings live", () => {
    const room = aBookClassroom([TEACHER, STUDENT, GUARDIAN]);
    const [teacher, student, guardian] = room.stores;
    teacher?.open(book, 4);
    teacher?.goto(5);
    teacher?.mark({ p: 5, x: 0.3, y: 0.6, k: 'mistake' });
    [student, guardian].forEach((s) => {
      expect(s?.state.getState()).toMatchObject({ book, page: 5 });
      expect(Object.values(s?.state.getState().marks ?? {})).toHaveLength(1);
    });
  });

  it('every live packet stays within 200 bytes', () => {
    const room = aBookClassroom([TEACHER, STUDENT]);
    const [teacher] = room.stores;
    teacher?.open(book, 1);
    teacher?.mark({ p: 1, x: 0.1234, y: 0.5678, k: 'tajweed' });
    teacher?.point({ p: 1, x: 0.1234, y: 0.5678 });
    expect(room.memory.stats().maxLiveBytes).toBeLessThanOrEqual(200);
  });

  it('a packet whose sender may not send it is dropped, whatever it says', () => {
    const room = aBookClassroom([TEACHER, STUDENT]);
    const [teacher, student] = room.stores;
    teacher?.open(book, 1);
    const close = new TextEncoder().encode('{"t":"close"}');
    room.memory.inject({ bytes: close, topic: BOOK_TOPIC, from: STUDENT });
    room.memory.inject({ bytes: close, topic: 'mushaf', from: TEACHER });
    expect(student?.state.getState().book).toEqual(book);
    expect(teacher?.state.getState().book).toEqual(book);
  });

  it("a student's ring reaches the teacher only while allowed", () => {
    const room = aBookClassroom();
    const teacher = room.join(TEACHER);
    const student = room.join(STUDENT);
    teacher.open(book, 1);
    student.mark({ p: 1, x: 0.5, y: 0.5, k: 'note' });
    expect(teacher.state.getState().marks).toEqual({});
    teacher.setStudentPerm(true);
    student.mark({ p: 1, x: 0.5, y: 0.5, k: 'note' });
    expect(Object.keys(teacher.state.getState().marks)).toHaveLength(1);
  });
});
