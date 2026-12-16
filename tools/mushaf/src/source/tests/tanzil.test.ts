import { describe, expect, it } from 'vitest';
import { splitTanzil, TANZIL_CREDIT } from '../index.ts';

const notice = [
  '# PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK',
  '#  Tanzil Quran Text (Uthmani, Version 1.1)',
  '#  Copyright (C) 2007-2026 Tanzil Project',
].join('\n');

describe('splitTanzil', () => {
  it('splits the ayah lines from the publisher notice', () => {
    const parts = splitTanzil(`one two\nthree\n\n\n${notice}\n`);
    expect(parts.lines).toEqual(['one two', 'three']);
    expect(parts.notice).toBe(`${notice}\n`);
  });

  it('keeps a blank line inside the text so the line count check catches it', () => {
    expect(splitTanzil(`one\n\ntwo\n\n${notice}`).lines).toEqual(['one', '', 'two']);
  });

  it('fails when the notice is missing', () => {
    expect(() => splitTanzil('one\ntwo\n')).toThrow(/notice/);
  });

  it('names the same edition and copyright as the notice', () => {
    expect(TANZIL_CREDIT).toContain('Tanzil Quran Text (Uthmani, Version 1.1)');
    expect(TANZIL_CREDIT).toContain('Copyright (C) 2007-2026 Tanzil Project');
    expect(TANZIL_CREDIT).toContain('tanzil.net');
  });
});
