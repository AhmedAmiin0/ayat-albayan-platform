import { describe, expect, it } from 'vitest';
import { memoryMushafStorage } from '../../../mushaf/testing/mushaf-storage.fake';
import { BOOK_ID, MARK_ID, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { createBookStore } from '../book-store';
import { forgetSavedBook } from '../book-saved';

const KEY = 'lesson-L1';
const book = { id: BOOK_ID, version: VERSION };

function teacherStore(storage: ReturnType<typeof memoryMushafStorage>, identity = 'teacher-1') {
  return createBookStore({ ...TEACHER, identity }, () => MARK_ID, { key: KEY, storage });
}

describe('book store: the teacher keeps the room book across a reload or a rejoin', () => {
  it('a new store of the same room starts from the saved book, page, rings and notes', () => {
    const storage = memoryMushafStorage();
    const before = teacherStore(storage);
    before.open(book, 14);
    before.setStudentPerm(true);
    before.mark({ p: 14, x: 0.5, y: 0.25, k: 'note' });
    before.setNote(MARK_ID, 'مد');
    before.point({ p: 14, x: 0.1, y: 0.1 });
    const after = teacherStore(storage, 'teacher-2');
    expect(after.state.getState()).toMatchObject({
      book,
      page: 14,
      studentPerm: true,
      marks: { [MARK_ID]: { b: BOOK_ID, v: VERSION, p: 14, x: 0.5, y: 0.25, k: 'note' } },
      notes: { [MARK_ID]: 'مد' },
      pointers: {},
    });
  });

  it('runs the sync once the saved book is read', () => {
    const ran: string[] = [];
    teacherStore(memoryMushafStorage()).whenReady(() => ran.push('ready'));
    expect(ran).toEqual(['ready']);
  });

  it('another room, a broken value or a foreign one starts empty', () => {
    const storage = memoryMushafStorage();
    teacherStore(storage).open(book, 3);
    const other = createBookStore(TEACHER, () => MARK_ID, { key: 'lesson-L2', storage });
    expect(other.state.getState().book).toBeNull();
    storage.write(`book:${KEY}`, '{"state":{"book":{"id":"x"}},"version":1}');
    expect(teacherStore(storage).state.getState().book).toBeNull();
    storage.write(`book:${KEY}`, 'not json');
    expect(teacherStore(storage).state.getState().book).toBeNull();
  });

  it('a student never saves the book; an ended room forgets it', () => {
    const storage = memoryMushafStorage();
    const student = createBookStore(STUDENT, () => MARK_ID, { key: KEY, storage });
    student.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 }, TEACHER);
    expect(storage.read(`book:${KEY}`)).toBeNull();
    teacherStore(storage).open(book, 2);
    forgetSavedBook({ key: KEY, storage });
    expect(storage.read(`book:${KEY}`)).toBeNull();
  });
});
