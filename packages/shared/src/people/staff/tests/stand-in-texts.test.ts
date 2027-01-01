import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import ar from '../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../i18n/en.json' with { type: 'json' };

const linesOf = (texts: unknown): string[] =>
  typeof texts === 'string'
    ? [texts]
    : Object.values(z.record(z.string(), z.unknown()).parse(texts)).flatMap(linesOf);

describe('what older versions cannot do, on the page of the switches', () => {
  it('is a fact about them and not an order to the reader', () => {
    const { roles, lessons } = ar.hr.settingsPage.older;
    for (const line of [roles, lessons]) expect(line).not.toMatch(/(^|[،\s])و?لا ت(فتح|حفظ)/);
    expect(roles).toMatch(/لا يمكن لنسخة أقدم .*ولا يمكن لصفحة قديمة/);
    expect(lessons).toMatch(/لا يمكن لنسخة أقدم/);
  });
});

describe('one word for each thing on the pages of a leave', () => {
  it('who had the lesson is the one on leave, never «the first teacher»', () => {
    expect(ar.hr.standIn.told.stand_in).toMatch(/الإجازة/);
    expect(en.hr.standIn.told.stand_in).toMatch(/on time off/);
    const lines = [...linesOf(ar.hr.standIn), ...linesOf(en.hr.standIn)];
    expect(lines.filter((line) => /الأول\/ى|first teacher/.test(line))).toEqual([]);
  });

  it('English calls these days «time off»; «leave» is only the way out of the page', () => {
    const { leave: _wayOut, ...web } = en.hr.standIn.web;
    const lines = linesOf({ ...en.hr.standIn, web });
    expect(lines.filter((line) => /\bleave\b/i.test(line))).toEqual([]);
  });

  it('nothing ready to save names no choice that a row may not have', () => {
    expect(ar.hr.standIn.web.noneReady).not.toMatch(/بديل|موعد/);
    expect(en.hr.standIn.web.noneReady).not.toMatch(/stand-in|time/);
  });
});
