import { describe, expect, it } from 'vitest';
import { ayahWordCount } from '../../../reports';
import { ayahKey, ayahOfWord, compareWordKeys, toAyahKey, toWordKey, wordKey, wordParts } from '..';

describe('word keys', () => {
  it('builds and splits surah:ayah:word', () => {
    expect(toWordKey(2, 255, 3)).toBe('2:255:3');
    expect(wordParts('2:255:3')).toEqual([2, 255, 3]);
    expect(ayahOfWord('114:6:2')).toBe('114:6');
    expect(toAyahKey(1, 7)).toBe('1:7');
  });

  it('accepts only words inside the mushaf', () => {
    expect(wordKey.safeParse('1:7:9').success).toBe(true);
    expect(wordKey.safeParse('1:8:1').success).toBe(false);
    expect(wordKey.safeParse('115:1:1').success).toBe(false);
    expect(wordKey.safeParse('2:286:0').success).toBe(false);
    expect(wordKey.safeParse('2:286').success).toBe(false);
    expect(wordKey.safeParse('2:1:1 ').success).toBe(false);
  });

  it("refuses a word past its ayah's word count", () => {
    expect(ayahWordCount({ surah: 1, ayah: 1 })).toBe(4);
    expect(ayahWordCount({ surah: 2, ayah: 282 })).toBe(128);
    expect(ayahWordCount({ surah: 115, ayah: 1 })).toBe(0);
    expect(wordKey.safeParse('1:1:4').success).toBe(true);
    expect(wordKey.safeParse('1:1:5').success).toBe(false);
    expect(wordKey.safeParse('2:282:128').success).toBe(true);
    expect(wordKey.safeParse('2:282:129').success).toBe(false);
    expect(wordKey.safeParse('114:6:3').success).toBe(true);
    expect(wordKey.safeParse('114:6:4').success).toBe(false);
  });

  it('accepts only ayahs inside the mushaf', () => {
    expect(ayahKey.safeParse('9:129').success).toBe(true);
    expect(ayahKey.safeParse('9:130').success).toBe(false);
    expect(ayahKey.safeParse('0:1').success).toBe(false);
  });

  it('sorts in mushaf order', () => {
    const keys = ['2:10:1', '1:7:2', '2:9:4', '2:10:0', '1:7:10'];
    expect([...keys].sort(compareWordKeys)).toEqual(['1:7:2', '1:7:10', '2:9:4', '2:10:0', '2:10:1']);
  });
});
