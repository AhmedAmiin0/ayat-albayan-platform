import { describe, expect, it } from 'vitest';
import ar from '../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../i18n/en.json' with { type: 'json' };

const slotsOf = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].flatMap(([, slot]) => slot ?? []).sort();

describe.each([
  ['ar', ar.hr.standIn, /إجازة|تغيير موعد|غياب|هذه المرة/],
  ['en', en.hr.standIn, /leave|away|absen|moved|reschedul|this time/i],
] as const)('a lesson given back to its own teacher (%s)', (_language, standIn, told) => {
  const { givenBack, confirmation } = standIn;

  it('fills the slots the notices give', () => {
    expect(slotsOf(givenBack.family.body)).toEqual(['day', 'student', 'teacher']);
    expect(slotsOf(givenBack.standIn.body)).toEqual(['day', 'student', 'teacher', 'time']);
    expect(slotsOf(confirmation)).toEqual(['teacher', 'when']);
  });

  it('says neither «moved» nor why, nor «this time only»', () => {
    const texts = Object.values(givenBack).flatMap(({ title, body }) => [title, body]);
    expect(texts.filter((text) => told.test(text))).toEqual([]);
  });
});
