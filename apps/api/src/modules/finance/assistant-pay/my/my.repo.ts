import { RIYADH_TZ } from '@ab/time';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import type { SortSpec } from '@/common/db/list-sort';
import { readPage } from '@/common/db/page';
import type { PageQuery } from '@/common/http/http';
import { maybe, pgError } from '@/common/db/errors';
import { MY_COMMISSION_SELECT, type MyCommissionSource } from './my.commissions.mapper';
import {
  MY_PAYMENT_SELECT,
  MY_STUDENT_COLUMNS,
  type MyPaymentSource,
  type MyStudentSource,
} from './my.mapper';

export interface StatementState {
  statement: { status: 'draft' | 'approved' | 'paid' } | null;
}
export type MyCommission = StatementState & {
  id: string;
  amount: number;
  currency: string;
  earned_at: string;
};
/** kind 'reversal': a commission voided after its statement was approved or paid (mig. 272). */
export type MyAdjustment = StatementState & {
  id: string;
  kind: string;
  amount: number;
  currency: string;
  effective_month: string;
};

/** RLS can hide the guardian row, so the embed may be null although the FK is not. */
const GUARDIAN_PHONES = z.array(
  z.object({ id: z.string(), guardian: z.object({ phone_e164: z.string() }).nullable() }),
);

/** Cap on the assistant's own payment list (newest first). */
export const MY_PAYMENTS_LIMIT = 500;

/** Index (assistant_id, earned_at); the id breaks ties in the same direction. */
const COMMISSION_ORDER: SortSpec<never> = {
  columns: {},
  fallback: [
    { column: 'earned_at', ascending: false },
    { column: 'id', ascending: false },
  ],
};

/**
 * What the signed-in assistant may read of the money tables (service role). Every method takes the
 * profile id from the login, and every query filters on it: another assistant's rows, and any
 * payment recorded by someone else, never match (rule 9; RLS in migrations 271 and 274 is the
 * second wall).
 */
@Injectable()
export class MyRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The students this assistant brought, newest first (v_assistant_students). */
  async students(assistantId: string): Promise<MyStudentSource[]> {
    const { data, error } = await this.db
      .from('v_assistant_students')
      .select(MY_STUDENT_COLUMNS)
      .eq('assistant_id', assistantId)
      .order('brought_at', { ascending: false })
      .order('student_id');
    if (error) throw pgError(error);
    return data;
  }

  /** Guardian phone of each student this assistant brought (student id → E.164), only that. */
  async guardianPhones(assistantId: string): Promise<Map<string, string>> {
    const { data, error } = await this.db
      .from('students')
      .select('id, guardian:guardians(phone_e164)')
      .eq('brought_by', assistantId);
    if (error) throw pgError(error);
    return new Map(
      GUARDIAN_PHONES.parse(data).flatMap((s) =>
        s.guardian?.phone_e164 ? [[s.id, s.guardian.phone_e164] as const] : [],
      ),
    );
  }

  /**
   * ONLY the payments this assistant recorded (recorded_by = self); the subscription is reached for
   * the student's name only.
   */
  async payments(assistantId: string): Promise<MyPaymentSource[]> {
    const { data, error } = await this.db
      .from('payments')
      .select(MY_PAYMENT_SELECT)
      .eq('recorded_by', assistantId)
      .order('paid_at', { ascending: false })
      .order('id')
      .limit(MY_PAYMENTS_LIMIT)
      .overrideTypes<MyPaymentSource[], { merge: false }>();
    if (error) throw pgError(error);
    return data;
  }

  async tz(assistantId: string): Promise<string> {
    const data = maybe(
      await this.db.from('profiles').select('tz').eq('id', assistantId).maybeSingle(),
    );
    // The database's own fallback (assistant_commission_plan, build_assistant_statement): Riyadh.
    return data?.tz ?? RIYADH_TZ;
  }

  /** Earned commissions with the status of the statement each sits in. */
  async commissions(assistantId: string): Promise<MyCommission[]> {
    const { data, error } = await this.db
      .from('assistant_commissions')
      .select('id, amount, currency, earned_at, statement:assistant_statements(status)')
      .eq('assistant_id', assistantId)
      .eq('status', 'earned')
      .overrideTypes<MyCommission[], { merge: false }>();
    if (error) throw pgError(error);
    return data;
  }

  /** One page of my commissions, newest first; with a window, only those earned in [from, to). */
  async commissionPage(
    assistantId: string,
    q: PageQuery & { window?: { from: string; to: string } },
  ): Promise<{ rows: MyCommissionSource[]; total: number }> {
    const read = () => {
      const mine = this.db
        .from('assistant_commissions')
        .select(MY_COMMISSION_SELECT, { count: 'exact' })
        .eq('assistant_id', assistantId);
      return q.window ? mine.gte('earned_at', q.window.from).lt('earned_at', q.window.to) : mine;
    };
    return readPage(read, q, COMMISSION_ORDER);
  }

  async adjustments(assistantId: string): Promise<MyAdjustment[]> {
    const { data, error } = await this.db
      .from('assistant_adjustments')
      .select('id, kind, amount, currency, effective_month, statement:assistant_statements(status)')
      .eq('assistant_id', assistantId)
      .overrideTypes<MyAdjustment[], { merge: false }>();
    if (error) throw pgError(error);
    return data;
  }
}
