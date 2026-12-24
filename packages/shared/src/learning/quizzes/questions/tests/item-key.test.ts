import { describe, expect, it } from 'vitest';
import { itemKey, questionPart, type QuestionPart } from '..';
import { text } from '../../testing';

const MEDIA = '3f1c2a7e-9b4d-4e1a-8c2f-1d2e3f4a5b6c';
const PARTS: QuestionPart[] = [
  text('1'),
  text('2'),
  text('الفجر'),
  text('الظهر'),
  { t: 'ayah', ayah: '1:2', from: 1, to: 4 },
  { t: 'ayah', ayah: '1:2', from: 1, to: 3 },
  { t: 'image', media: MEDIA },
  { t: 'sound', media: MEDIA },
  { t: 'image', media: MEDIA.replace('3', '4') },
  { t: 'sound', media: MEDIA.replace('3', '4') },
  { t: 'ayah', ayah: '1:2', from: 1, to: 12 },
  { t: 'ayah', ayah: '1:2', from: 11, to: 2 },
];

describe('itemKey', () => {
  it('differs for every item, and is the same for the same one', () => {
    expect(new Set(PARTS.map(itemKey)).size).toBe(PARTS.length);
    expect(itemKey(text('الفجر'))).toBe(itemKey(text('الفجر')));
  });

  it('does not depend on the order the database keeps the fields in', () => {
    const stored = { to: 4, from: 1, t: 'ayah', ayah: '1:2' };
    expect(itemKey(questionPart.parse(stored))).toBe(
      itemKey({ t: 'ayah', ayah: '1:2', from: 1, to: 4 }),
    );
  });

  it('is told apart in a thousand near texts', () => {
    const near = Array.from({ length: 1000 }, (_, i) => itemKey(text(`الآية ${i}`)));
    expect(new Set(near).size).toBe(1000);
  });
});
