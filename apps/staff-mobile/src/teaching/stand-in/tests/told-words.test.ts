import { LEAVE_CHOICES } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { firstLesson } from '@/teaching/stand-in/testing/leave.fixture';
import { toldWords } from '@/teaching/stand-in/told-words';

const C = t.hr.standIn;
const M = t.hr.phone.lessons;
const row = firstLesson().build();
const huda = { name: 'هدى سمير', is_regular: false, has_login: true };
const mahmoud = { name: 'محمود علي', is_regular: true, has_login: true };
const told = (ask: Partial<Parameters<typeof toldWords>[0]>) =>
  toldWords({ row, choice: 'stand_in', teacher: huda, viewerTz: 'Africa/Cairo', ...ask });

test('every choice says who is told; only a stand-in has a sentence for the family', () => {
  for (const choice of LEAVE_CHOICES) expect(told({ choice }).line).toBe(C.told[choice]);
  expect(told({ choice: 'keep' }).family).toBeNull();
  expect(told({ teacher: null }).family).toBeNull();
});

test('what the family reads: the day in its own zone, who teaches, never why', () => {
  // 21:30 UTC is still Monday in Cairo and already Tuesday in Riyadh, where the family lives.
  const late = firstLesson().lesson('x', '2027-01-18T21:30:00.000Z', '2027-01-18T22:30:00.000Z');
  const { family } = told({ row: late.build() });
  for (const word of ['طالبة 1', 'الثلاثاء', 'هدى سمير', 'هذه المرة فقط']) {
    expect(family).toContain(word);
  }
  expect(family).not.toMatch(/[{}]|إجازة|محمود/);
});

test('given back to its own teacher: who is told then, and no «this time only»', () => {
  const { line, family } = told({ teacher: mahmoud });
  expect(line).toBe(C.toldGivenBack);
  expect(family).toContain('مع محمود علي.');
  expect(family).not.toContain('هذه المرة فقط');
});

test('a teacher without an account is phoned, never «told»', () => {
  const silent = { ...huda, has_login: false };
  expect(told({ teacher: silent }).line).toContain('بلا حساب على المنصة: هدى سمير.');
  const away = firstLesson().withoutLogin().build();
  expect(told({ row: away }).line).toContain('محمود علي');
  expect(told({ row: away, choice: 'keep', teacher: null }).line).toContain(C.noAccount.keep);
  expect(told({ row: away, teacher: null }).line).toBe(C.told.stand_in);
  const started = firstLesson().withoutLogin().started().build();
  expect(told({ row: started, choice: 'keep', teacher: null }).line).toBe(M.startedKeep);
});

test('several students: each family reads its own children only, one stands for them', () => {
  const group = { id: 'f6100000-0000-4000-8000-000000000001', name: 'حلقة النور' };
  const { family } = told({ row: { ...firstLesson().group(3).build(), group } });
  expect(family).toContain('تقرأ كل أسرة أسماء أبنائها فقط');
  expect(family).toContain('حلقة طالبة 1 يوم');
  expect(family).not.toMatch(/طالبة 2|حلقة النور|[{}]/);
});

test('once its hour has come nobody gets a message, whatever is chosen', () => {
  const started = firstLesson().started().build();
  const line = (choice: 'keep' | 'cancel') => told({ row: started, choice, teacher: null }).line;
  expect(line('keep')).toBe(M.startedKeep);
  expect(line('cancel')).toBe(C.toldStartedCancel);
});
