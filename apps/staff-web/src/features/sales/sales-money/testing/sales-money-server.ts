import type { SalesFamilyStudent, SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import { dueOf } from '@ab/money';
import { quotedFor } from '@ab/money/testing';
import type { SeenCall } from '@ab/testing/mock-call';
import { ApiError } from '@ab/web-kit';
import { z } from 'zod';
import {
  CHAT_RECEIPTS,
  OPEN_SUB,
  paymentView,
  SALES_QUOTE,
  soldSub,
} from '@/features/sales/sales-money/sales-money-fixture';
import { onceById, saveAnswers } from './save-answers';

const paid = z.looseObject({
  clientRequestId: z.uuid(),
  subscriptionId: z.string(),
  amount: z.number(),
  attachments: z.array(z.string()),
});
const bought = z.looseObject({
  clientRequestId: z.uuid(),
  studentId: z.string(),
});

const isOwed = (pkg: SalesMoneySubscriptionView) => pkg.due > 0;

/**
 * The sales money API as it books: a known clientRequestId is answered with its first booking, a
 * package as it is by now, whatever is sent with it. A stored file belongs to one payment, and the
 * family lists only the packages still owed. `answers` decides what becomes of the next saves.
 */
export function salesMoneyServer(family: SalesFamilyStudent[]) {
  const packages = new Map(family.flatMap((s) => s.open).map((pkg) => [pkg.id, pkg]));
  const files = new Set<string>();
  const payments = onceById<SalesPaymentView>();
  const created = onceById<SalesMoneySubscriptionView>();
  const answers = saveAnswers();
  let stored = 0;

  const pay = (body: unknown) => {
    const { clientRequestId, subscriptionId, amount, attachments } = paid.parse(body);
    return payments.book(clientRequestId, () => {
      const pkg = packages.get(subscriptionId) ?? OPEN_SUB;
      const inUse = attachments.some((path) => files.has(path));
      if (inUse) throw new ApiError(409, { code: 'attachment_in_use' });
      attachments.forEach((path) => files.add(path));
      const sum = pkg.paid + amount;
      packages.set(pkg.id, { ...pkg, paid: sum, due: dueOf(pkg, sum) });
      return { ...paymentView(), subscription_id: pkg.id, amount };
    });
  };
  const create = (body: unknown) => {
    const { clientRequestId, studentId } = bought.parse(body);
    const pkg = created.book(clientRequestId, () => {
      const child = family.find(({ id }) => id === studentId) ?? OPEN_SUB.student;
      const { id, code, name } = child;
      return { ...soldSub(body), id: crypto.randomUUID(), student: { id, code, name } };
    });
    if (pkg.student.id !== studentId) throw new ApiError(409, { code: 'client_request_reused' });
    const now = packages.get(pkg.id) ?? pkg;
    packages.set(pkg.id, now);
    return now;
  };
  const nextPath = () => `${OPEN_SUB.id}/${(stored += 1)}.jpg`;
  const writes: Record<string, (body: unknown) => unknown> = {
    '/sales/payments': (body) => answers.give(() => pay(body)),
    '/sales/subscriptions': (body) => answers.give(() => create(body)),
    '/sales/subscriptions/quote': (body) => quotedFor(body, SALES_QUOTE),
    '/sales/payments/receipt-from-chat': () => ({ receipt_path: nextPath() }),
    '/sales/payments/receipt-upload-url': () => ({
      bucket: 'receipts',
      path: nextPath(),
      token: 'token',
      signed_url: 'https://signed',
    }),
  };
  const openOf = (id: string) =>
    [...packages.values()].filter((pkg) => pkg.student.id === id && isOwed(pkg));
  /** A child whose new package is there is no longer due for one. */
  const dueNow = (child: SalesFamilyStudent) =>
    child.renew_due && created.all().every((pkg) => pkg.student.id !== child.id);
  const familyNow = () => ({
    students: family.map((s) => ({ ...s, open: openOf(s.id), renew_due: dueNow(s) })),
  });
  const reads: Record<string, () => unknown> = {
    '/sales/money/family': familyNow,
    '/sales/money/chat-receipts': () => CHAT_RECEIPTS,
    '/sales/subscriptions/teachers': () => [],
  };
  return {
    answers,
    /** Every package is paid elsewhere. */
    payInFull: () =>
      packages.forEach((pkg, id) => packages.set(id, { ...pkg, paid: pkg.price, due: 0 })),
    /** Money of a package is given back elsewhere. */
    refund: (id: string, amount: number) => {
      const pkg = packages.get(id) ?? OPEN_SUB;
      const paid = pkg.paid - amount;
      packages.set(id, { ...pkg, paid, due: dueOf(pkg, paid) });
    },
    read: ({ path }: SeenCall) => reads[path.split('?')[0] ?? '']?.() ?? {},
    write: ({ path, body }: SeenCall) => writes[path]?.(body),
    booked: () => [
      ...payments.all().map((p) => `${p.subscription_id}: ${p.amount}`),
      ...created.all().map((pkg) => `${pkg.student.name}: ${pkg.duration}`),
    ],
  };
}
