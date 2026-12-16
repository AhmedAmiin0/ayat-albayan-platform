import { describe, expect, it } from 'vitest';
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
