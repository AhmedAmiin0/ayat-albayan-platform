import { WA_TEXT_MAX } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { splitForSend } from './send-parts';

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
    const lines = Array.from({ length: 200 }, (_, i) => `${String(i).padStart(3, '0')} ${'ب'.repeat(20)}`);
    const text = `${lines.join('\n')}x`;
    expect(text).toHaveLength(5000);
    const { head, rest } = splitForSend(text, WA_TEXT_MAX);
    expect(head.length).toBeLessThanOrEqual(WA_TEXT_MAX);
    expect(`${head}\n${rest}`).toBe(text);
  });
});
