import type { SubscriptionStatus } from '@ab/catalog';
import { netPaid, type ReceivableIn } from '@ab/money';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readAll, readChunked } from '@/common/db/read-all';

const SUB =
  'id, price, currency, starts_on, status, cancel_kind, stop_owed_amount, student:students!inner(id, code, name, guardian:guardians(name, phone_e164))';
/**
 * A trial package never owes, nor an unused-cancelled one (a mistake, nothing
 * paid); every other status can (an expired package may still be unpaid), and so can a STOPPED one
 * (migration 991: the course stopped, the money kept).
 */
const OWING = ['unpaid', 'active', 'paused', 'expired'] as const satisfies readonly Exclude<
  SubscriptionStatus,
  'trial' | 'cancelled'
>[];
const OWING_FILTER = `status.in.(${OWING.join(',')}),cancel_kind.eq.stopped`;

/** The student embed is null once its row is gone; such a package is dropped. */
type Fetched = Omit<ReceivableIn, 'student' | 'guardian'> & {
  student: {
    id: string;
    code: string | null;
    name: string;
    guardian: ReceivableIn['guardian'];
  } | null;
};

/**
 * Packages and their net paid for receivables (service role; admin-only routes).
 * A test student's package never owes (docs/65 DATA-6).
 */
@Injectable()
export class ReceivablesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async packages(): Promise<ReceivableIn[]> {
    const rows = await readAll<Fetched>((from, to) =>
      this.db
        .from('subscriptions')
        .select(SUB)
        .or(OWING_FILTER)
        .gt('price', 0)
        .eq('student.is_test', false)
        .order('starts_on')
        .order('id')
        .range(from, to),
    );
    return rows.flatMap((r) =>
      r.student
        ? [
            {
              id: r.id,
              student: { id: r.student.id, code: r.student.code ?? '', name: r.student.name },
              guardian: r.student.guardian,
              price: r.price,
              currency: r.currency,
              starts_on: r.starts_on,
              status: r.status,
              cancel_kind: r.cancel_kind,
              stop_owed_amount: r.stop_owed_amount,
            },
          ]
        : [],
    );
  }

  /** Net paid (payments − refunds) per package, in its own currency. */
  async paid(subscriptionIds: readonly string[]): Promise<Map<string, number>> {
    const rows = await readChunked(subscriptionIds, (chunk) =>
      this.db.from('payments').select('subscription_id, amount, kind').in('subscription_id', chunk),
    );
    const by = new Map<string, { amount: number; kind: 'payment' | 'refund' }[]>();
    for (const r of rows)
      by.set(r.subscription_id, [
        ...(by.get(r.subscription_id) ?? []),
        { amount: r.amount, kind: r.kind },
      ]);
    return new Map([...by.entries()].map(([id, list]) => [id, netPaid(list)]));
  }
}
