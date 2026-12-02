import type { Tables } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';

type Sub = Tables<'subscriptions'>;
/** Whitelisted subscription columns: never price, currency, fx_*, price_source or notes. */
export type HistorySubscriptionRow = Pick<
  Sub,
  | 'id'
  | 'package'
  | 'status'
  | 'starts_on'
  | 'renews_on'
  | 'lessons_total'
  | 'lessons_used_before'
  | 'created_at'
>;
export interface HistoryBalanceRow {
  subscription_id: string | null;
  lessons_used: number | null;
  remaining: number | null;
  ended_at: string | null;
}
/** A payment as date, kind, amount and currency: never method, receipt, fx or note. */
export type HistoryPaymentRow = Pick<
  Tables<'payments'>,
  'id' | 'subscription_id' | 'paid_at' | 'kind' | 'amount' | 'currency'
>;
/**
 * An audit row reduced to its date and the status before / after (json paths, nothing else of the
 * row).
 */
export interface HistoryAuditRow {
  entity_id: string;
  at: string;
  before_status: string | null;
  after_status: string | null;
}

export interface HistoryBundle {
  student: { id: string; code: string | null; name: string };
  subscriptions: HistorySubscriptionRow[];
  balances: HistoryBalanceRow[];
  payments: HistoryPaymentRow[];
  audit: HistoryAuditRow[];
}

type Head = Pick<HistoryBundle, 'student' | 'subscriptions'>;
type Trail = Pick<HistoryBundle, 'balances' | 'payments' | 'audit'>;

/**
 * GET /sales/subscriptions/:id/history reads (service role; SalesAcademyService checks the
 * ownership first).
 */
@Injectable()
export class SalesHistoryRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The subscription's student, or null for an unknown id. */
  async studentOf(subscriptionId: string): Promise<string | null> {
    const data = maybe(
      await this.db
        .from('subscriptions')
        .select('student_id')
        .eq('id', subscriptionId)
        .maybeSingle(),
    );
    return data?.student_id ?? null;
  }

  async history(studentId: string): Promise<HistoryBundle | null> {
    const head = await this.head(studentId);
    if (!head) return null;
    const ids = head.subscriptions.map((s) => s.id);
    if (ids.length === 0) return { ...head, balances: [], payments: [], audit: [] };
    return { ...head, ...(await this.trail(ids)) };
  }

  private async head(studentId: string): Promise<Head | null> {
    const [student, subs] = await Promise.all([
      this.db.from('students').select('id, code, name').eq('id', studentId).maybeSingle(),
      this.db
        .from('subscriptions')
        .select(
          'id, package, status, starts_on, renews_on, lessons_total, lessons_used_before, created_at',
        )
        .eq('student_id', studentId)
        .order('starts_on')
        .order('created_at'),
    ]);
    if (student.error) throw pgError(student.error);
    if (subs.error) throw pgError(subs.error);
    return student.data ? { student: student.data, subscriptions: subs.data } : null;
  }

  private async trail(ids: string[]): Promise<Trail> {
    const [balances, payments, audit] = await Promise.all([
      this.db
        .from('v_subscription_balance')
        .select('subscription_id, lessons_used, remaining, ended_at')
        .in('subscription_id', ids),
      this.db
        .from('payments')
        .select('id, subscription_id, paid_at, kind, amount, currency')
        .in('subscription_id', ids)
        .order('paid_at'),
      this.db
        .from('audit_log')
        .select('entity_id, at, before_status:before->>status, after_status:after->>status')
        .eq('entity', 'subscriptions')
        .in('entity_id', ids)
        .order('at')
        .overrideTypes<HistoryAuditRow[], { merge: false }>(),
    ]);
    for (const r of [balances, payments, audit]) if (r.error) throw pgError(r.error);
    return {
      balances: balances.data ?? [],
      payments: payments.data ?? [],
      audit: audit.data ?? [],
    };
  }
}
