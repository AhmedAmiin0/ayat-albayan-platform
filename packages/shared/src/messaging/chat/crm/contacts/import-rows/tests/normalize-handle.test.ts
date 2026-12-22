import { describe, expect, it } from 'vitest';
import { normalizeHandle } from '..';

describe('normalizeHandle', () => {
  it.each([
    ['test.handle', 'test.handle'],
    ['  @@Test_Handle ', 'test_handle'],
    ['https://www.instagram.com/Test.Handle/', 'test.handle'],
    ['instagram.com/test.handle?igsh=abc', 'test.handle'],
    ['http://m.facebook.com/test.page#about', 'test.page'],
    ['facebook.com/@test.page', 'test.page'],
    ['FB.com/test.page', 'test.page'],
    ['  https://instagram.com/test.handle/reels  ', 'test.handle'],
    ['instagram.community', 'instagram.community'],
  ])('reads %j as %s', (raw, handle) => {
    expect(normalizeHandle(raw)).toBe(handle);
  });

  it.each(['', '  ', '@', 'two words', 'https://instagram.com/', 'instagram.com', 'x'.repeat(101)])(
    'refuses %j',
    (raw) => {
      expect(normalizeHandle(raw)).toBeNull();
    },
  );

  it.each(['-', '0', 'NA', 'n/a', 'No', 'none', 'NULL', 'لا', ' لا يوجد ', '...', '؟', '—'])(
    'drops the placeholder %j',
    (raw) => {
      expect(normalizeHandle(raw)).toBeNull();
    },
  );

  it('keeps a handle that only starts like a placeholder', () => {
    expect(normalizeHandle('no.reply')).toBe('no.reply');
    expect(normalizeHandle('00')).toBe('00');
  });

  it('keeps the longest handle the contract allows', () => {
    expect(normalizeHandle('x'.repeat(100))).toBe('x'.repeat(100));
  });
});
