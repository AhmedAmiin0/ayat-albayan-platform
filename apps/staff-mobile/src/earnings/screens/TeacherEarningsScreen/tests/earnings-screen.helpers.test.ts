import { teacherName } from '@ab/schedule';
import { t, locale } from '@ab/mobile-kit';
import { SESSIONS } from '@/earnings/testing/fixtures';
import {
  canPay,
  earningsTitle,
  payLabel,
  toggled,
} from '@/earnings/screens/TeacherEarningsScreen/earnings-screen.helpers';

test('toggled: the first tick adds the session, the second removes it, the old map stays', () => {
  const [row] = SESSIONS;
  if (!row) throw new Error('fixture');
  const empty = new Map();
  const once = toggled(empty, row);
  expect([...once.keys()]).toEqual([row.id]);
  expect(toggled(once, row).size).toBe(0);
  expect(empty.size).toBe(0);
});

test('earningsTitle: the teacher joins the title once loaded', () => {
  const teacher = { display_name_ar: 'أ', display_name_en: 'A' };
  expect(earningsTitle(undefined)).toBe(t.earnings.title);
  expect(earningsTitle(teacher)).toBe(`${t.earnings.title} · ${teacherName(teacher, locale)}`);
});

test('payLabel: a count with ticks, the plain label without', () => {
  expect(payLabel(0)).toBe(t.earnings.pay);
  expect(payLabel(3)).toBe(t.earnings.payChosen.replace('{count}', '3'));
});

test('canPay: only a loaded, positive outstanding balance', () => {
  expect(canPay(undefined)).toBe(false);
  expect(canPay(0)).toBe(false);
  expect(canPay(-5)).toBe(false);
  expect(canPay(10)).toBe(true);
});
