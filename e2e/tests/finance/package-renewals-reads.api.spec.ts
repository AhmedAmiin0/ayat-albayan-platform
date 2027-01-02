import { STOP_FRAGMENTS } from '@ab/shared';
import { expect, test } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

// The API asks the database these things about a finished package (docs/30 §6), and its unit tests
// have no database: here PostgREST itself must know every relation and filter of them. The words
// are the API's own (renewals/store, renewals/preview, links/automatic, sales-family.repo), and the
// ids are nobody's, so nothing is read or changed.

const NOBODY = ['00000000-0000-4000-8000-0000000000e9'];
const SINCE = '2026-12-01T00:00:00Z';
const LINK_ROW = 'package_renewals!package_renewals_link_id_fkey';
const RULE = 'package_rule:schedule_rules!lessons_rule_id_fkey()';
const EVERYBODY = 'lesson_students(student_id, attendance, student:students(guardian_id))';

const env = (name: string): string => z.string().min(1).parse(process.env[name]);
const service = (): SupabaseClient =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false },
  });

const READS: Record<string, (db: SupabaseClient) => PromiseLike<{ error: unknown }>> = {
  'the packages a transfer may not pay': (db) =>
    db
      .from('payment_links')
      .select(`subscription_id, processing, renewal:${LINK_ROW}(link_id)`)
      .in('subscription_id', NOBODY)
      .eq('status', 'open')
      .or(`expires_at.gt.${SINCE},processing.is.true`),
  'the links the platform made by itself': (db) =>
    db
      .from('payment_links')
      .select(`id, renewal:${LINK_ROW}!inner(link_id)`)
      .in('student_id', NOBODY)
      .order('created_at', { ascending: false }),
  'the child and the family of a package': (db) =>
    db
      .from('subscriptions')
      .select(
        'id, student:students!inner(id, name, status, guardian:guardians!inner(id, tz, phone_e164))',
      )
      .in('id', NOBODY),
  'the payments of a family': (db) =>
    db
      .from('payments')
      .select('created_at, subscription:subscriptions!inner(student:students!inner(guardian_id))')
      .eq('kind', 'payment')
      .in('subscription.student.guardian_id', NOBODY)
      .gte('created_at', SINCE),
  'a lesson nobody spoke for yet': (db) =>
    db
      .from('lesson_students')
      .select(`student_id, lesson:lessons!inner(id, status, ${RULE}, everybody:${EVERYBODY})`)
      .in('student_id', NOBODY)
      .is('attendance', null)
      .eq('chargeable', true)
      .not('lesson.status', 'in', '(cancelled_by_teacher,cancelled_by_admin,rescheduled)')
      .gte('lesson.starts_at', SINCE)
      .lte('lesson.ends_at', SINCE)
      .eq('lesson.package_rule.counted_on', 'package')
      .or('rule_id.is.null,package_rule.not.is.null', { referencedTable: 'lesson' })
      .order('lesson_id')
      .order('student_id')
      .range(0, 999),
  'a family that asked to stop': (db) =>
    db
      .from('messages')
      .select('phone_e164, body')
      .in('phone_e164', ['+966500001399'])
      .eq('direction', 'inbound')
      .or(STOP_FRAGMENTS.map((piece) => `body.ilike."*${piece}*"`).join(','))
      .order('created_at')
      .order('id')
      .range(0, 999),
  'the packages that finished lately': (db) =>
    db
      .from('v_subscription_balance')
      .select('subscription_id, ended_at')
      .lte('remaining', 0)
      .gte('ended_at', '2999-01-01T00:00:00Z')
      .order('ended_at', { ascending: false })
      .limit(1),
};

test.describe('what the API asks about a finished package', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [what, read] of Object.entries(READS)) {
    test(`the database knows the question: ${what}`, async () => {
      const { error } = await read(service());
      expect(error).toBeNull();
    });
  }
});
