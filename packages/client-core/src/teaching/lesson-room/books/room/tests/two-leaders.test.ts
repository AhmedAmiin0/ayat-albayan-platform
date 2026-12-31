import { describe, expect, it, vi } from 'vitest';
import { aBookClassroom } from '../../testing/book-classroom';
import { ADMIN, BOOK_ID, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';

const book = { id: BOOK_ID, version: VERSION };

describe('two leaders in one room (docs/82 §4)', () => {
  it('hiding and showing a book loses neither one’s marks, and sends no sync', () => {
    vi.useFakeTimers();
    const { memory, join } = aBookClassroom();
    const teacher = join(TEACHER);
    const admin = join(ADMIN);
    const student = join(STUDENT);
    vi.runAllTimers();
    teacher.open(book, 14);
    const byTeacher = teacher.mark({ p: 14, x: 0.2, y: 0.2, k: 'mistake' });
    const byAdmin = admin.mark({ p: 14, x: 0.8, y: 0.8, k: 'tajweed' });
    const before = memory.sent().length;
    admin.close();
    teacher.open(teacher.state.getState().last?.book ?? book, 14);
    admin.close();
    admin.open(admin.state.getState().last?.book ?? book, 14);
    const sent = memory.sent().slice(before);
    expect(sent.map((s) => s.msg?.t)).toEqual(['close', 'open', 'close', 'open']);
    expect(JSON.stringify(sent)).not.toContain('last');
    for (const store of [teacher, admin, student]) {
      const { marks, page } = store.state.getState();
      expect([page, Object.keys(marks).toSorted()]).toEqual([14, [byTeacher, byAdmin].toSorted()]);
    }
    vi.useRealTimers();
  });
});
