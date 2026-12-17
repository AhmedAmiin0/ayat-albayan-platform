import { describe, expect, it } from 'vitest';
import { attachMarks, isMarkOnly } from '../index.ts';

describe('attachMarks', () => {
  it('knows a token made only of pause or section marks', () => {
    expect(isMarkOnly('\u06D6')).toBe(true);
    expect(isMarkOnly('\u06DE')).toBe(true);
    expect(isMarkOnly('\u06E9')).toBe(true);
    expect(isMarkOnly('\u06DA\u06D7')).toBe(true);
    expect(isMarkOnly('لَآ')).toBe(false);
    expect(isMarkOnly('ٱلْكِتَٰبُ\u06DB')).toBe(false);
  });

  it('attaches a mark token to the word before it, so word numbers do not move', () => {
    const out = attachMarks(['ذَٰلِكَ', 'ٱلْكِتَٰبُ', '\u06DB', 'لَا', 'رَيْبَ', '\u06DB', '\u06D6']);
    expect(out).toEqual(['ذَٰلِكَ', 'ٱلْكِتَٰبُ \u06DB', 'لَا', 'رَيْبَ \u06DB \u06D6']);
  });

  it('attaches a mark that opens the ayah to the first word', () => {
    expect(attachMarks(['\u06DE', 'إِنَّ', 'ٱللَّهَ'])).toEqual(['\u06DE إِنَّ', 'ٱللَّهَ']);
  });

  it('leaves a line without marks unchanged', () => {
    expect(attachMarks(['قُلْ', 'هُوَ'])).toEqual(['قُلْ', 'هُوَ']);
  });
});
