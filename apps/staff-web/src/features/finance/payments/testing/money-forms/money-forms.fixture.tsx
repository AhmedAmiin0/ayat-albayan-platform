import { soldPackage } from '@ab/money/testing';
import { studentListItemFixture, studentProfileFixture } from '@ab/shared/testing';
import { fireEvent, screen, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import { InvoicesPage } from '@/features/finance/finance/InvoicesPage';
import { PaymentsPage } from '@/features/finance/payments/PaymentsPage';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard';
import { SubscriptionsPage } from '@/features/finance/subscriptions/SubscriptionsPage';
import { balanceOf, PAYMENT, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import * as earnings from '@/features/finance/teacher-earnings/fixtures';
import { TeacherEarningsPage } from '@/features/finance/teacher-earnings/TeacherEarningsPage';
import { StudentProfilePage } from '@/features/people/students/profile/StudentProfilePage';
import type { MoneyForm, SentBody } from './money-forms.types';

const { student } = WEEKLY;
const PART_PAID = { ...WEEKLY, paid: 100 };
const INVOICE = {
  id: 'inv-1',
  rule_id: 'r1',
  kind: 'package',
  mime: 'image/png',
  size_bytes: 10,
  source: 'upload',
  created_at: '2026-10-01T09:00:00Z',
  students: [student],
  payment_id: null,
};
const ENDED = studentProfileFixture({ id: student.id, name: student.name, status: 'expired' });

/** The answer of the first line whose words are in the path; an empty list for any other. */
const reads = (lines: [part: string, answer: unknown][]) => (path: string) =>
  (lines.find(([part]) => path.includes(part)) ?? ['', earnings.page([])])[1];
const money = z.object({ amount: z.number(), currency: z.string().default('EGP') });
const payment = (body: SentBody, replayed: boolean) => ({
  ...PAYMENT,
  ...money.parse(body),
  replayed,
});

/** Presses the button that opens the form once the page offers it. */
async function openWith(name: string | RegExp) {
  const opener = () => screen.getAllByRole<HTMLButtonElement>('button', { name })[0];
  await vi.waitFor(() => expect(opener()?.disabled).toBe(false));
  fireEvent.click(await vi.waitFor(() => opener() ?? expect.fail(`no «${String(name)}»`)));
}
async function openAndPickStudent() {
  await openWith(t.payments.record);
  const dialog = within(await screen.findByRole('dialog'));
  fireEvent.change(dialog.getByRole('searchbox'), { target: { value: student.name } });
  fireEvent.click(await dialog.findByRole('button', { name: new RegExp(student.name) }));
}

const named = (text: string) => new RegExp(text.split('{amount}')[0] ?? text);
const PAYS = {
  permissions: ['payments.read', 'payments.write'],
  post: '/payments',
  view: payment,
  entry: t.payments.note,
  press: t.payments.record,
  saving: t.common.saving,
  saved: new RegExp(t.payments.saved),
  found: named(t.payments.bookedEarlier),
} as const satisfies Partial<MoneyForm>;
const PACKAGE = {
  permissions: [],
  post: '/subscriptions',
  view: (body) => ({ ...WEEKLY, ...soldPackage(body, WEEKLY) }),
  entry: t.subscriptions.notes,
  press: t.common.save,
  saving: t.common.saving,
  saved: new RegExp(t.subscriptions.saved),
  found: new RegExp(t.subscriptions.saved),
} as const satisfies Partial<MoneyForm>;
const PICKER: [string, unknown][] = [
  ['/subscriptions', earnings.page([WEEKLY])],
  ['/students', earnings.page([studentListItemFixture({ id: student.id, name: student.name })])],
];

export const MONEY_FORMS: MoneyForm[] = [
  {
    ...PAYS,
    name: "payment on the student's card",
    page: () => <BalanceCard student={student} />,
    read: () => balanceOf([WEEKLY]),
    open: () => openWith(t.payments.record),
  },
  {
    ...PAYS,
    name: 'payment on the payments page',
    page: () => <PaymentsPage search={{}} onSearch={vi.fn()} />,
    read: reads([...PICKER, ['/payments', { ...earnings.page([PAYMENT]), totals: [] }]]),
    open: openAndPickStudent,
  },
  {
    ...PAYS,
    name: 'payment of an invoice',
    page: () => <InvoicesPage search={{}} onSearch={vi.fn()} />,
    read: reads([...PICKER, ['/invoices', earnings.page([INVOICE])]]),
    open: () => openWith(t.finance.recordFromInvoice),
  },
  {
    ...PAYS,
    name: 'refund on the packages page',
    page: () => <SubscriptionsPage search={{}} onSearch={vi.fn()} onOpenStudent={vi.fn()} />,
    read: reads([['/subscriptions', earnings.page([PART_PAID])]]),
    open: () => openWith(t.finance.refund),
    press: t.finance.refund,
    saved: new RegExp(t.finance.refundSaved),
    found: named(t.finance.refundedEarlier),
  },
  {
    ...PAYS,
    name: "a teacher's pay",
    permissions: ['earnings.write'],
    page: () => <TeacherEarningsPage teacherId="t1" />,
    read: reads([
      ['/sessions', earnings.page(earnings.SESSIONS)],
      ['/payments', earnings.page([earnings.PAYMENT])],
      ['/teacher-earnings/t1', earnings.BALANCE],
    ]),
    open: () => openWith(new RegExp(t.earnings.pay)),
    post: '/teacher-earnings/t1/payments',
    view: (body, replayed) => ({
      payment: { ...earnings.PAYMENT, ...money.parse(body) },
      replayed,
    }),
    press: t.earnings.confirm,
    saving: t.earnings.saving,
    saved: new RegExp(`${t.earnings.saved}|${t.earnings.replayed}`),
  },
  {
    ...PACKAGE,
    name: "new package on the student's card",
    page: () => <BalanceCard student={student} />,
    read: () => balanceOf([WEEKLY]),
    open: () => openWith(t.subscriptions.new),
  },
  {
    ...PACKAGE,
    name: "renewal on the student's page",
    page: () => <StudentProfilePage studentId={student.id} tab="course" onTab={vi.fn()} />,
    read: reads([
      ['/balance', balanceOf([WEEKLY])],
      [`/students/${student.id}`, ENDED],
    ]),
    open: () => openWith(t.students.renew),
  },
];
