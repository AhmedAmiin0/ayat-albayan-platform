import type { BookMessage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import type { BookSender } from '../../model';
import { createBookStore } from '../../store';
import { BOOK_ID, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { createBookPen, slidesOnWords, typedToolShown } from '..';

const open = { t: 'open', b: BOOK_ID, v: VERSION, p: 2, k: 'text' } as const;
const word = (w: number) => ({ n: 12, h: 1 as const, w });

function viewer(me: BookSender) {
  let n = 0;
  const store = createBookStore(me, () => `00000000-0000-4000-8000-00000000000${(n += 1)}`);
  store.receive(open, TEACHER);
  store.receive({ t: 'perm', student: true }, TEACHER);
  const sent: BookMessage[] = [];
  store.onSend((m) => sent.push(m));
  const pen = createBookPen(store);
  const slide = (...words: number[]) => {
    words.forEach((w) => pen.slideWord(word(w)));
    pen.slideEnd();
  };
  const kinds = () => Object.values(store.state.getState().words).map((m) => `${m.w}:${m.k}`);
  return { store, pen, sent, slide, kinds };
}

describe('a slide on a typed book sets and never doubles (docs/82 §5)', () => {
  it.each(['mistake', 'tajweed'] as const)('%s marks each crossed word once', (kind) => {
    const v = viewer(TEACHER);
    v.pen.pick(kind);
    v.slide(1, 2, 3, 2, 1);
    expect(v.kinds()).toEqual([`1:${kind}`, `2:${kind}`, `3:${kind}`]);
    expect(v.sent.map((m) => m.t)).toEqual(['wmark', 'wmark', 'wmark']);
  });

  it('skips a word that carries the whole-word kind; a letter’s mark or another kind is not it', () => {
    const v = viewer(TEACHER);
    v.store.markWord({ ...word(1), k: 'mistake' });
    v.store.markWord({ ...word(2), k: 'tajweed' });
    v.store.markWord({ ...word(3), l: 0, k: 'mistake' });
    v.sent.length = 0;
    v.slide(1, 2, 3);
    expect(v.sent).toHaveLength(2);
    expect(v.kinds().filter((k) => k.endsWith('mistake'))).toHaveLength(4);
  });

  it('letter marking ignores a slide', () => {
    const v = viewer(TEACHER);
    v.pen.setLetters(true);
    v.slide(1, 2);
    expect([v.kinds(), v.pen.state.getState().letterFor]).toEqual([[], null]);
  });

  it('the note tool opens the note of the last word only, once the slide ends', () => {
    const v = viewer(TEACHER);
    v.pen.pick('note');
    v.pen.slideWord(word(1));
    v.pen.slideWord(word(2));
    expect(v.pen.state.getState().noteFor).toBeNull();
    v.pen.slideEnd();
    const last = v.sent.at(-1);
    expect(v.kinds()).toEqual(['1:note', '2:note']);
    expect(v.pen.state.getState().noteFor).toBe(last?.t === 'wmark' ? last.id : '');
  });

  it('a slide with another tool leaves an open note as it is', () => {
    const v = viewer(TEACHER);
    v.pen.pick('note');
    v.pen.tapWord(word(1));
    const { noteFor } = v.pen.state.getState();
    v.pen.pick('mistake');
    v.slide(2, 3);
    expect(v.pen.state.getState().noteFor).toBe(noteFor);
  });

  it('erase clears every mark of each crossed word', () => {
    const v = viewer(TEACHER);
    v.store.markWord({ ...word(1), k: 'mistake' });
    v.store.markWord({ ...word(1), l: 0, k: 'tajweed' });
    v.store.markWord({ ...word(3), k: 'note' });
    v.pen.pick('erase');
    v.slide(1, 2);
    expect(v.kinds()).toEqual(['3:note']);
  });
});

describe('an allowed student sliding on a typed book (docs/82 §5)', () => {
  it('marks nothing until a tool is picked', () => {
    const v = viewer(STUDENT);
    v.slide(1, 2);
    expect(v.sent).toEqual([]);
    v.pen.pick('mistake');
    v.slide(1, 2);
    expect(v.kinds()).toEqual(['1:mistake', '2:mistake']);
  });

  it('the eraser does not slide: one gesture cannot clear the teacher’s marks', () => {
    const v = viewer(STUDENT);
    const mark = { t: 'wmark', id: BOOK_ID, p: 2, ...word(1), k: 'mistake' } as const;
    v.store.receive(mark, TEACHER);
    v.pen.pick('erase');
    v.slide(1, 2);
    expect([v.kinds(), v.sent]).toEqual([['1:mistake'], []]);
  });

  it.each(['point', 'highlight'] as const)('a tap with %s marks nothing either', (left) => {
    const v = viewer(STUDENT);
    v.pen.pick(left);
    v.pen.tapWord(word(1));
    expect(v.sent).toEqual([]);
    v.pen.pick('tajweed');
    v.pen.tapWord(word(1));
    expect(v.kinds()).toEqual(['1:tajweed']);
  });

  it('with letters on and no tool, no letter choice opens; an open one marks nothing', () => {
    const v = viewer(STUDENT);
    v.pen.setLetters(true);
    v.pen.tapWord(word(1));
    expect(v.pen.state.getState().letterFor).toBeNull();
    v.pen.pick('mistake');
    v.pen.tapWord(word(1));
    v.pen.pick('point');
    v.pen.pickLetter(0);
    expect(v.sent).toEqual([]);
  });
});

describe('what the tools panel of a typed book says (docs/82 §5)', () => {
  it('a leftover tool is a leader’s mistake; a student has none until they pick one', () => {
    expect([typedToolShown('point', true), typedToolShown('highlight', false)]).toEqual([
      'mistake',
      null,
    ]);
    expect(typedToolShown('erase', false)).toBe('erase');
  });

  it('a slide works with letters off, or with the eraser', () => {
    expect([slidesOnWords('note', false), slidesOnWords('note', true)]).toEqual([true, false]);
    expect(slidesOnWords('erase', true)).toBe(true);
  });
});
