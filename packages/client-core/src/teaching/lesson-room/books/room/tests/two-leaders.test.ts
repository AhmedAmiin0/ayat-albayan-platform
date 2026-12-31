import { BOOK_SYNC_MAX_BYTES } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BookStore } from '../../store';
import { aBookClassroom } from '../../testing/book-classroom';
import { ADMIN, BOOK_ID, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';

const book = { id: BOOK_ID, version: VERSION };

const marksOf = (store: BookStore): string[] =>
  Object.keys(store.state.getState().marks).toSorted();

/** What the button's «show» does to the store: the remembered book on its page. */
function showAgain(store: BookStore): void {
  const { last } = store.state.getState();
  if (last) store.open(last.book, last.page);
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('two leaders in one room (docs/82 §4)', () => {
  it('hiding and showing a book loses neither one’s marks, and no sync replaces any', () => {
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
    showAgain(teacher);
    admin.close();
    showAgain(admin);
    const sent = memory.sent().slice(before);
    expect(sent.map((s) => s.msg?.t)).toEqual(['close', 'open', 'sync', 'close', 'open', 'sync']);
    expect(sent.some((s) => s.msg?.t === 'sync' && s.msg.first)).toBe(false);
    expect(JSON.stringify(sent)).not.toContain('last');
    for (const store of [teacher, admin, student]) {
      expect(store.state.getState().page).toBe(14);
      expect(marksOf(store)).toEqual([byTeacher, byAdmin].toSorted());
    }
  });
});

describe('a leader who joined while the book was hidden (docs/82 §4)', () => {
  /** The teacher marks `count` spots and hides the book; the admin joins and the repeats end. */
  function joinedWhileHidden(count: number) {
    const room = aBookClassroom();
    const teacher = room.join(TEACHER);
    teacher.open(book, 14);
    for (let i = 0; i < count; i += 1)
      teacher.mark({ p: 14, x: (i % 100) / 100, y: Math.floor(i / 100) / 100, k: 'mistake' });
    teacher.close();
    const admin = room.join(ADMIN);
    vi.runAllTimers();
    return { room, teacher, admin };
  }

  it('gets its marks with the show, so the first leader’s reconnect loses none', () => {
    const { room, teacher, admin } = joinedWhileHidden(3);
    const before = marksOf(teacher);
    expect(marksOf(admin)).toEqual([]);
    showAgain(teacher);
    expect(marksOf(admin)).toEqual(before);
    const own = admin.mark({ p: 14, x: 0.9, y: 0.9, k: 'tajweed' });
    room.rejoin(teacher);
    vi.runAllTimers();
    expect(before).toHaveLength(3);
    expect(marksOf(teacher)).toEqual([...before, own].toSorted());
  });

  it('keeps a mark the other leader has and the first one lacks', () => {
    const { teacher, admin } = joinedWhileHidden(1);
    const own = 'ffffffff-0000-4000-8000-000000000001';
    admin.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 14 }, TEACHER);
    admin.receive({ t: 'mark', id: own, p: 14, x: 0.9, y: 0.9, k: 'note' }, ADMIN);
    showAgain(teacher);
    expect(marksOf(admin)).toEqual([...marksOf(teacher), own].toSorted());
  });

  it('sends them after the open in chunks that fit, none of them a replacing one', () => {
    const { room, teacher, admin } = joinedWhileHidden(400);
    const before = room.memory.sent().length;
    showAgain(teacher);
    const [first, ...syncs] = room.memory.sent().slice(before);
    expect(first?.msg?.t).toBe('open');
    expect(syncs.length).toBeGreaterThan(1);
    expect(syncs.every(({ msg }) => msg?.t === 'sync' && !msg.first)).toBe(true);
    expect(room.memory.stats().maxBytes).toBeLessThanOrEqual(BOOK_SYNC_MAX_BYTES);
    expect(marksOf(admin)).toHaveLength(400);
  });

  it('a book without marks sends its open alone', () => {
    const { room, teacher } = joinedWhileHidden(0);
    const before = room.memory.sent().length;
    showAgain(teacher);
    expect(room.memory.sent().slice(before).map((s) => s.msg?.t)).toEqual(['open']);
  });
});
