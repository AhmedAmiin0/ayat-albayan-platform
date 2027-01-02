import ar from '@ab/shared/i18n/ar.json';
import { aLeaveLesson } from '@ab/shared/testing';
import { expect, it } from 'vitest';
import { familyNotice } from '..';

const HOME_TZ = 'Asia/Riyadh';
const row = aLeaveLesson().build();
const read = (over: Partial<Parameters<typeof familyNotice>[0]> = {}) =>
  familyNotice({
    row,
    teacher: { name: 'هدى سمير', is_regular: false },
    words: ar.hr.standIn,
    day: (at, tz) => `${at.toISOString()} ${tz}`,
    viewerTz: 'Europe/London',
    ...over,
  });

it('is the message the family gets, its day in the zone of the student', () => {
  expect(read()).toBe(
    `ستكون حلقة طالبة 1 يوم ${row.lesson.starts_at} ${HOME_TZ} في موعدها نفسه مع هدى سمير هذه المرة فقط.`,
  );
});

it('says nothing of «this time only» when the lesson goes back to its own teacher', () => {
  const text = read({ teacher: { name: 'محمود علي', is_regular: true } });
  expect(text).toContain('مع محمود علي.');
  expect(text).not.toContain('هذه المرة فقط');
});

it('names one child of a lesson of several, for a family reads about its own children only', () => {
  const text = read({ row: aLeaveLesson().group(3).build() });
  expect(text).toContain('طالبة 1');
  expect(text).not.toContain('طالبة 2');
});

it('uses the zone of the reader when the lesson knows no student', () => {
  const bare = { ...row, lesson: { ...row.lesson, students: [] } };
  expect(read({ row: bare })).toContain('Europe/London');
});
