import { WA_TEXT_MAX } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { splitAllForSend, splitForSend } from '../send-parts';

const longPaste = () => {
  const line = (i: number) => `${String(i).padStart(3, '0')} ${'ب'.repeat(20)}`;
  const lines = Array.from({ length: 200 }, (_, i) => line(i));
  return `${lines.join('\n')}x`;
};

describe('splitForSend: a reply longer than one WhatsApp text', () => {
  it('a text that fits is one part', () => {
    expect(splitForSend('السلام عليكم', 20)).toEqual({ head: 'السلام عليكم', rest: '' });
    expect(splitForSend('a'.repeat(20), 20)).toEqual({ head: 'a'.repeat(20), rest: '' });
  });

  it('cuts at the last line break that fits; the break is the seam', () => {
    expect(splitForSend('سطر أول\nسطر ثان', 10)).toEqual({ head: 'سطر أول', rest: 'سطر ثان' });
  });

  it('a line break right at the limit still counts', () => {
    expect(splitForSend('aaaa\nbbbb', 4)).toEqual({ head: 'aaaa', rest: 'bbbb' });
  });

  it('one long line: cut at the last space', () => {
    expect(splitForSend('one two three', 9)).toEqual({ head: 'one two', rest: 'three' });
  });

  it('no break or space: a hard cut at the limit, nothing lost', () => {
    expect(splitForSend('abcdefghij', 4)).toEqual({ head: 'abcd', rest: 'efghij' });
  });

  it('a break at the very start is no seam (no empty part)', () => {
    expect(splitForSend('\nabcdef', 3)).toEqual({ head: '\nab', rest: 'cdef' });
  });

  it('5,000 characters on 200 lines: the first part fits, the two parts give back every line', () => {
    const text = longPaste();
    expect(text).toHaveLength(5000);
    const { head, rest } = splitForSend(text, WA_TEXT_MAX);
    expect(head.length).toBeLessThanOrEqual(WA_TEXT_MAX);
    expect(`${head}\n${rest}`).toBe(text);
  });
});

describe('splitAllForSend: every part of a long reply, in order', () => {
  it('a text that fits is one part; an empty text none', () => {
    expect(splitAllForSend('السلام عليكم', 20)).toEqual(['السلام عليكم']);
    expect(splitAllForSend('', 20)).toEqual([]);
  });

  it('cuts again and again until each part fits', () => {
    expect(splitAllForSend('aa bb cc dd', 5)).toEqual(['aa bb', 'cc dd']);
    expect(splitAllForSend('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });

  it('5,000 characters on 200 lines: each part fits, joined at their seams they are the paste', () => {
    const text = longPaste();
    const parts = splitAllForSend(text, WA_TEXT_MAX);
    expect(parts).toHaveLength(2);
    parts.forEach((part) => expect(part.length).toBeLessThanOrEqual(WA_TEXT_MAX));
    expect(parts.join('\n')).toBe(text);
  });
});
