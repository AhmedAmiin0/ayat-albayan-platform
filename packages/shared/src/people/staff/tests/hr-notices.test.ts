import { describe, expect, it } from 'vitest';
import ar from '../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../i18n/en.json' with { type: 'json' };

const slotsOf = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].flatMap(([, slot]) => slot ?? []).sort();
const LANGUAGES = [
  ['ar', ar.hr],
  ['en', en.hr],
] as const;

describe('what a stand-in notice says (docs/83 §5.7)', () => {
  it('tells the family who teaches, in the words of the board', () => {
    expect(ar.hr.standIn.notice.family.body).toBe(
      'ستكون حلقة {student} يوم {day} في موعدها نفسه مع {teacher} هذه المرة فقط.',
    );
  });

  it.each(LANGUAGES)('fills the same slots in every language (%s)', (_language, { standIn }) => {
    const { family, newTeacher, firstTeacher, kept } = standIn.notice;
    expect([family, newTeacher, firstTeacher, kept].map(({ body }) => slotsOf(body))).toEqual([
      ['day', 'student', 'teacher'],
      ['day', 'student', 'time'],
      ['day', 'student', 'teacher', 'time'],
      ['day', 'student', 'time'],
    ]);
  });

  it.each([
    ['ar', ar.hr, /إجازة|تغيير موعد|غياب|مرض|سبب|ظرف/],
    ['en', en.hr, /leave|away|absen|sick|ill\b|moved|reschedul|because|reason/i],
  ] as const)(
    'never says «moved», nor that somebody is away, nor why (%s)',
    (_language, hr, told) => {
      const { notice, cancelReason } = hr.standIn;
      const texts = Object.values(notice).flatMap(({ title, body }) => [title, body]);
      expect([...texts, cancelReason].filter((text) => told.test(text))).toEqual([]);
    },
  );
});

describe('the notices about papers', () => {
  it.each(LANGUAGES)('name neither the person nor the paper (%s)', (_language, { papers }) => {
    const { reminder, sent } = papers;
    const texts = [reminder.title, reminder.body, sent.title, sent.body];
    expect(texts.flatMap(slotsOf)).toEqual([]);
  });

  it('stay true for a reminder that goes out after the last day', () => {
    expect([ar.hr.papers.reminder.body, en.hr.papers.reminder.body]).toEqual([
      'اقترب آخر يوم في إحدى أوراقك أو مرّ. افتح صفحة «أوراقي» في تطبيق الجوال لمعرفة التفاصيل.',
      'The last day of one of your papers is near or has passed. Open “My papers” in the phone app to see the details.',
    ]);
  });

  it('send the person to the page by the name it has in the phone app', () => {
    expect(ar.hr.papers.reminder.body).toContain(`«${ar.hr.phone.papers.title}»`);
    expect(en.hr.papers.reminder.body).toContain(`“${en.hr.phone.papers.title}”`);
  });

  it.each(LANGUAGES)('tell the office how many, and only the day (%s)', (_language, { papers }) => {
    const { title, body } = papers.officeReminder;
    expect([title, body.one, body.two].map(slotsOf)).toEqual([[], ['day'], ['day']]);
    expect([body.few, body.other].map(slotsOf)).toEqual([
      ['day', 'n'],
      ['day', 'n'],
    ]);
  });
});

describe('the dialog that deletes a paper', () => {
  it('says what is left of it afterwards', () => {
    expect([ar.hr.papers.deleteDialog, en.hr.papers.deleteDialog]).toEqual([
      {
        gone: 'تُحذف الورقة نهائيًا.',
        copyStays: 'تُحذف الورقة من المنصة، وقد تبقى نسخة منها في Google Drive.',
      },
      {
        gone: 'The paper is deleted for good.',
        copyStays: 'The paper is deleted from the platform. A copy of it may stay on Google Drive.',
      },
    ]);
  });
});
