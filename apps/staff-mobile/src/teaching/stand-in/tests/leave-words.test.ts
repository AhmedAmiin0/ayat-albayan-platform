import { t } from '@ab/mobile-kit';
import {
  familySentence,
  girlsNote,
  leaveLeft,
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

test('a group that has a name is called by it, also to the family', () => {
  const group = { id: 'f6100000-0000-4000-8000-000000000001', name: 'حلقة النور' };
  const row = { ...firstLesson().group(3).build(), group };
  expect(studentNames(row)).toBe('حلقة النور');
  expect(familySentence(row, 'هدى سمير')).toContain('حلقة النور');
  expect(familySentence(row, 'هدى سمير')).not.toContain('طالبة 1');
});

test('open lessons are counted with the Arabic plural', () => {
  expect(leaveLeft(1)).toBe('حلقة واحدة تحتاج قرارًا');
  expect(leaveLeft(2)).toBe('حلقتان تحتاجان قرارًا');
  expect(leaveLeft(5)).toBe('5 حلقات تحتاج قرارًا');
  expect(leaveLeft(12)).toBe('12 حلقة تحتاج قرارًا');
});

test('why a teacher stands there, and how busy the week is', () => {
  const words = (patch = {}) => teacherFacts(candidate(patch), 'سارة');
  expect(words()).toBe('3 حلقات هذا الأسبوع');
  expect(words({ taught_before: true })).toBe('درّست سارة من قبل، 3 حلقات هذا الأسبوع');
  expect(words({ taught_before: true, gender: 'male' })).toContain('درّس سارة من قبل');
  expect(words({ is_regular: true, taught_before: true })).toBe(`${M.regular}، 3 حلقات هذا الأسبوع`);
  expect(words({ lessons_that_week: 0, over_max: true })).toBe(`${M.weekNone}، ${M.overMax}`);
});

test('a proposal whose week is not read yet says only what is known', () => {
  const { proposed } = firstLesson().propose({ taught_before: true }).build();
  expect(proposed && teacherFacts(proposed, 'سارة')).toBe('درّست سارة من قبل');
  expect(teacherFacts({ ...candidate(), lessons_that_week: undefined }, 'سارة')).toBe('');
});

test('why only women are listed: a girl in the lesson, or a gender nobody entered', () => {
  const unknown = { ...boy, gender: null };
  expect(girlsNote(firstLesson().build())).toBe(M.womenOnly);
  expect(girlsNote(firstLesson().of(boy).build())).toBeNull();
  expect(girlsNote(firstLesson().of(boy, unknown).build())).toBe(M.genderUnknown);
});

test('what the family reads: the day in its own zone, who teaches, never why', () => {
  // 21:30 UTC is still Monday in Cairo and already Tuesday in Riyadh, where the family lives.
  const late = firstLesson().lesson('x', '2027-01-18T21:30:00.000Z', '2027-01-18T22:30:00.000Z');
  const words = familySentence(late.build(), 'هدى سمير');
  expect(words).toContain('طالبة 1');
  expect(words).toContain('الثلاثاء');
  expect(words).toContain('هدى سمير');
  expect(words).not.toContain('محمود');
  expect(words).not.toMatch(/[{}]|إجازة/);
});
