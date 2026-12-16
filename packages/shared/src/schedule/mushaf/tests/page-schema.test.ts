import { describe, expect, it } from 'vitest';
import { mushafPage } from '..';

const page = { v: 1, p: 1, b: [{ t: 'surah', s: 1 }] };

describe('mushafPage', () => {
  it('accepts the text credit carried by every generated page', () => {
    const credit = 'Tanzil Quran Text (Uthmani, Version 1.1), tanzil.net';
    expect(mushafPage.parse({ ...page, c: credit }).c).toBe(credit);
  });

  it('keeps the credit optional', () => {
    expect(mushafPage.safeParse(page).success).toBe(true);
  });

  it('refuses an empty credit', () => {
    expect(mushafPage.safeParse({ ...page, c: '' }).success).toBe(false);
  });
});
