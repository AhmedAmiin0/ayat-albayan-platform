import { describe, expect, it } from 'vitest';
import { seenText, typedText } from '.';

const short = typedText(5);

describe('typedText', () => {
  it('stores what was typed, marks of direction too, without the spaces around it', () => {
    expect(short.parse('  3 > 2 ')).toBe('3 > 2');
    expect(short.parse('\u200Eأب\u200E')).toBe('\u200Eأب\u200E');
  });

  it('counts its length after the spaces are gone', () => {
    expect([' 12345 ', '123456'].map((typed) => short.safeParse(typed).success)).toEqual([
      true,
      false,
    ]);
  });

  it.each([
    ['', 'blank'],
    [' \u200F\u200B ', 'blank'],
    ['﴿', 'use_ayah_button'],
    ['﴾', 'use_ayah_button'],
  ])('refuses %o as %s', (typed, message) => {
    expect(short.safeParse(typed).error?.issues.map((issue) => issue.message)).toEqual([message]);
  });
});

describe('seenText', () => {
  it('takes out what the eye does not see, and nothing that shapes a letter', () => {
    expect(seenText('\u061C\u200B\u200E\u200F\u202A\u202E\u2066\u2069\uFEFFأ ب')).toBe('أ ب');
    expect(seenText('می\u200Cروم')).toBe('می\u200Cروم');
  });
});
