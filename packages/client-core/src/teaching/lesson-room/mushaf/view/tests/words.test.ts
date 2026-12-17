import { describe, expect, it } from 'vitest';
import { PAGE_ONE } from '../../testing';
import { lastMarkLine, mushafWordLabel } from '../mushaf-words';

const PLAIN = { mark: null, shaded: false, pointer: null } as const;
const WORDS = {
  word: '{word} · {ayah}',
  kinds: { mistake: 'M', tajweed: 'T', note: 'N' },
  shaded: 'S',
  comma: '، ',
  pointer: { me: 'me', teacher: 'teacher', other: 'other' },
  number: (n: number) => `#${n}`,
};

describe('a word spoken label', () => {
  it('names the word and its verse only when nothing is on it', () => {
    expect(mushafWordLabel(PLAIN, { word: '2:255:3', text: 'w' }, WORDS)).toBe('w · #255');
  });

  it('separates the parts with the comma of the viewer language', () => {
    const view = { mark: 'note', shaded: false, pointer: null } as const;
    const english = { ...WORDS, comma: ', ' };
    expect(mushafWordLabel(view, { word: '1:1:1', text: 'w' }, english)).toBe('w · #1, N');
  });

  it('adds its mark, its shade and who points at it', () => {
    const view = { mark: 'tajweed', shaded: true, pointer: 'teacher' } as const;
    expect(mushafWordLabel(view, { word: '1:1:1', text: 'w' }, WORDS)).toBe(
      'w · #1، T، S، teacher',
    );
  });
});

describe('the guardian status line', () => {
  const words = { status: '{word}: {kind}', kinds: WORDS.kinds, place: () => 'elsewhere' };

  it('is empty before the first mark', () => {
    expect(lastMarkLine(null, { page: PAGE_ONE, words })).toBe('');
  });

  it('names the word on the page on screen, else its place', () => {
    const on = lastMarkLine({ w: '1:2:2', k: 'mistake' }, { page: PAGE_ONE, words });
    expect(on).toBe('لِلَّهِ: M');
    const off = lastMarkLine({ w: '2:2:1', k: 'note' }, { page: PAGE_ONE, words });
    expect(off).toBe('elsewhere: N');
  });
});
