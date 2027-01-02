import { describe, expect, it } from 'vitest';
import { questionPart } from '..';
import { text } from '../../testing';

const MEDIA = '3f1c2a7e-9b4d-4e1a-8c2f-1d2e3f4a5b6c';
const messageOf = (part: unknown) => questionPart.safeParse(part).error?.issues[0]?.message;

describe('questionPart', () => {
  it.each([
    text('ما معنى الفلق؟'),
    { t: 'ayah', ayah: '1:2', from: 1, to: 4 },
    { t: 'ayah', ayah: '1:2', from: 4, to: 4 },
    { t: 'image', media: MEDIA },
    { t: 'sound', media: MEDIA },
  ])('accepts %o', (part) => {
    expect(questionPart.parse(part)).toEqual(part);
  });

  it('sends typed ayah brackets to the ayah button', () => {
    expect(messageOf(text('﴿الحمد لله'))).toBe('use_ayah_button');
    expect(messageOf(text('الحمد لله﴾'))).toBe('use_ayah_button');
  });

  it('refuses empty and over-long text', () => {
    expect(questionPart.safeParse(text('   ')).success).toBe(false);
    expect(questionPart.safeParse(text('ا'.repeat(300))).success).toBe(true);
    expect(questionPart.safeParse(text('ا'.repeat(301))).success).toBe(false);
  });

  it('refuses a text nobody can see', () => {
    expect(questionPart.safeParse(text('\u200F \u2067\u2069')).success).toBe(false);
  });

  it('stores one spelling of each text, name and file', () => {
    expect(questionPart.parse(text('\u0627\u0653ية'))).toEqual(text('\u0622ية'));
    const upper = { t: 'image', media: MEDIA.toUpperCase() };
    expect(questionPart.parse(upper)).toEqual({ t: 'image', media: MEDIA });
    const padded = ['01:2', '1:02'].map((ayah) => ({ t: 'ayah', ayah, from: 1, to: 1 }));
    expect(padded.map((part) => questionPart.safeParse(part).success)).toEqual([false, false]);
  });

  it.each([
    { t: 'ayah', ayah: '1:2', from: 3, to: 2 },
    { t: 'ayah', ayah: '1:2', from: 1, to: 5 },
  ])('refuses words the ayah does not have: %o', (part) => {
    expect(messageOf(part)).toBe('words_outside');
  });

  it('refuses an ayah the surah does not have', () => {
    expect(questionPart.safeParse({ t: 'ayah', ayah: '1:8', from: 1, to: 1 }).success).toBe(false);
  });
});
