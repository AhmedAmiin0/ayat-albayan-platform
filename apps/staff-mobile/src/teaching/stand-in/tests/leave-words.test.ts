import { t } from '@ab/mobile-kit';
import {
  girlsNote,
  leaveLeft,
  lessonNotes,
  studentNames,
  teacherFacts,
} from '@/teaching/stand-in/leave-words';
import { candidate, firstLesson } from '@/teaching/stand-in/testing/leave.fixture';

const M = t.hr.phone.lessons;
const boy = { id: 'f6000000-0000-4000-8000-000000000009', name: 'يوسف', gender: 'male' } as const;

test('every student of a lesson is named', () => {
  expect(studentNames(firstLesson().build())).toBe('طالبة 1');
  expect(studentNames(firstLesson().group(3).build())).toBe('طالبة 1، طالبة 2، طالبة 3');
});

test('a group that has a name is called by it', () => {
  const group = { id: 'f6100000-0000-4000-8000-000000000001', name: 'حلقة النور' };
  const row = { ...firstLesson().group(3).build(), group };
  expect(studentNames(row)).toBe('حلقة النور');
});

test('open lessons are counted with the Arabic plural', () => {
  expect(leaveLeft(1)).toBe('حلقة واحدة تحتاج قرارًا');
  expect(leaveLeft(2)).toBe('حلقتان تحتاجان قرارًا');
  expect(leaveLeft(5)).toBe('5 حلقات تحتاج قرارًا');
  expect(leaveLeft(12)).toBe('12 حلقة تحتاج قرارًا');
});

const sara = firstLesson()
  .of({ ...boy, name: 'سارة', gender: 'female' })
  .build();

test('why a teacher stands there, and how busy the week of the lesson is', () => {
  const words = (patch = {}) => teacherFacts(candidate(patch), sara);
  expect(words()).toBe('3 حلقات في أسبوع الحلقة');
  expect(words({ taught_before: true })).toBe('سبق أن درّست سارة، 3 حلقات في أسبوع الحلقة');
  expect(words({ taught_before: true, gender: 'male' })).toContain('سبق أن درّس سارة');
  const regular = `${M.regular}، 3 حلقات في أسبوع الحلقة`;
  expect(words({ is_regular: true, taught_before: true })).toBe(regular);
  expect(words({ lessons_that_week: 0, over_max: true })).toBe(`${M.weekNone}، ${M.overMax}`);
});

test('a teacher who taught one of several students is not said to have taught them all', () => {
  const words = (patch = {}) => teacherFacts(candidate(patch), firstLesson().group(2).build());
  expect(words({ taught_before: true })).toContain(M.taughtSome.female);
  expect(words({ taught_before: true, gender: 'male' })).toContain(M.taughtSome.male);
  expect(words({ taught_before: true })).not.toContain('طالبة');
});

test('a proposal whose week is not read yet says only what is known', () => {
  const { proposed } = firstLesson().propose({ taught_before: true }).build();
  expect(proposed && teacherFacts(proposed, sara)).toBe('سبق أن درّست سارة');
  expect(teacherFacts({ ...candidate(), lessons_that_week: undefined }, sara)).toBe('');
});

test('phone and web say the same fact in the same words', () => {
  const web = t.hr.standIn.web;
  expect(M.taughtSome).toEqual(web.reasons.beforeSome);
  expect(M.taughtBefore).toEqual(web.reasons.before);
  expect(M.overMax).toBe(web.picker.overMax);
});

test('why only women are listed: a girl in the lesson, or a gender nobody entered', () => {
  const unknown = { ...boy, gender: null };
  expect(girlsNote(firstLesson().build())).toBe(M.womenOnly);
  expect(girlsNote(firstLesson().of(boy).build())).toBeNull();
  expect(girlsNote(firstLesson().of(boy, unknown).build())).toBe(M.genderUnknown);
});

test('what the person should know before choosing', () => {
  const viewer = { tz: 'Asia/Riyadh', cycle: '24' } as const;
  const notes = (row = firstLesson()) => lessonNotes(row.build(), viewer);
  const time = '2027-01-19T16:00:00.000Z';
  expect(notes()).toEqual([]);
  expect(notes(firstLesson().nobodyFits())).toEqual([M.nobody]);
  expect(notes(firstLesson().asked(time))).toEqual([
    expect.stringContaining('19 يناير'),
    M.askedWhy,
  ]);
  // Nobody is proposed once the hour has come, which is not the same as nobody being free.
  expect(notes(firstLesson().started())).toEqual([M.started]);
  expect(notes(firstLesson().asked(time).started())).toEqual([
    expect.stringContaining('19 يناير'),
    M.started,
  ]);
});
