import { describe, expect, it } from 'vitest';
import { BOOK_ID, GUARDIAN, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { aBookClassroom } from '../../testing/book-classroom';

const book = { id: BOOK_ID, version: VERSION };
const at = (i: number) => ({
  p: 7,
  x: (i % 100) / 100,
  y: Math.floor(i / 100) / 10,
  k: 'mistake' as const,
});

describe('book late joiners', () => {
  it('a student who joins late gets the book, page, permission and 200 rings', () => {
    const room = aBookClassroom([TEACHER]);
    const [teacher] = room.stores;
    teacher?.open(book, 7);
    teacher?.setStudentPerm(true);
    for (let i = 0; i < 200; i += 1) teacher?.mark(at(i));
    const student = room.join(STUDENT);
    expect(student.state.getState()).toMatchObject({ book, page: 7, studentPerm: true });
    expect(Object.keys(student.state.getState().marks)).toHaveLength(200);
  });

  it('a guardian, who cannot ask, gets the page unasked on joining', () => {
    const room = aBookClassroom([TEACHER]);
    room.stores[0]?.open(book, 2);
    const guardian = room.join(GUARDIAN);
    expect(guardian.state.getState()).toMatchObject({ book, page: 2 });
  });

  it('a student who joins before the teacher asks, and the teacher pushes on arrival', () => {
    const room = aBookClassroom([STUDENT]);
    const teacher = room.join(TEACHER);
    teacher.open(book, 3);
    expect(room.stores[0]?.state.getState()).toMatchObject({ book, page: 3 });
  });
});
