import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { IDS } from '@/modules/teaching/booking/booking.fakes';
import type { BookingPayload } from '@/modules/teaching/booking/core/booking.mapper';
import { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';

const RESULT = {
  rule_id: 'R1',
  student_ids: [IDS.s1],
  guardian_ids: [IDS.g1],
  lessons: [{ id: 'L1', starts_at: '2026-10-04 14:00:00+00', ends_at: '2026-10-04 14:45:00+00' }],
  message_ids: ['M1'],
  invoice_id: 'I1',
};
const PAYLOAD = { rule: {} } as unknown as BookingPayload;
const book = (rpc: { data?: unknown; error?: { code?: string; message: string } }[]) => {
  const { db, calls } = fakeDb({ 'rpc:create_booking': rpc });
  return { run: () => new BookingRepo(db, fakePolicy()).createBooking(PAYLOAD, 'actor'), calls };
};
const failure = async (p: Promise<unknown>) => {
  const e: unknown = await p.catch((err: unknown) => err);
  if (!(e instanceof HttpException)) throw new Error('expected an HttpException');
  return { status: e.getStatus(), body: e.getResponse() };
};

describe('BookingQueries.createBooking — makeup and invoice errors (R-SCH-10)', () => {
  it('returns the invoice id of the booking', async () => {
    const { run } = book([{ data: RESULT }]);
    expect(await run()).toMatchObject({ rule_id: 'R1', invoice_id: 'I1' });
  });

  it('P0001 makeup_not_eligible (the lesson changed meanwhile) → 409', async () => {
    const { run } = book([{ error: { code: 'P0001', message: 'makeup_not_eligible' } }]);
    expect(await failure(run())).toMatchObject({ status: 409, body: { code: 'makeup_not_eligible' } });
  });

  it('P0001 course_exists (the package got its course meanwhile, migration 20261106000501) → 409', async () => {
    const { run } = book([{ error: { code: 'P0001', message: 'course_exists' } }]);
    expect(await failure(run())).toMatchObject({ status: 409, body: { code: 'course_exists' } });
  });

  it('P0001 teacher_clash (the teacher was booked at this time meanwhile) → 409 teacher_clash', async () => {
    const { run, calls } = book([{ error: { code: 'P0001', message: 'teacher_clash' } }]);
    expect(await failure(run())).toMatchObject({ status: 409, body: { code: 'teacher_clash' } });
    expect(calls).toHaveLength(1);
  });

  it('the start create_booking moves back (migration 20261219000700): 409 moved meanwhile, 400 counted', async () => {
    const changed = book([{ error: { code: 'P0001', message: 'start_date_changed' } }]);
    expect(await failure(changed.run())).toMatchObject({ status: 409, body: { code: 'start_date_changed' } });
    const counted = book([{ error: { code: 'P0001', message: 'starts_before_subscription' } }]);
    const body = { code: 'starts_before_subscription' };
    expect(await failure(counted.run())).toMatchObject({ status: 400, body });
  });

  it('23505 lessons_makeup_of_key (another admin booked it a moment ago) → 409 makeup_exists', async () => {
    const message = 'duplicate key value violates unique constraint "lessons_makeup_of_key"';
    const { run, calls } = book([{ error: { code: '23505', message } }]);
    expect(await failure(run())).toMatchObject({ status: 409, body: { code: 'makeup_exists' } });
    expect(calls).toHaveLength(1);
  });

  it('23505 guardian_phones_pkey (a new guardian on a family\'s second number, migration 973) → 409 number_taken', async () => {
    const message = 'duplicate key value violates unique constraint "guardian_phones_pkey"';
    const { run, calls } = book([{ error: { code: '23505', message } }]);
    expect(await failure(run())).toMatchObject({ status: 409, body: { code: 'number_taken' } });
    expect(calls).toHaveLength(1);
  });

  it.each(['schedule_rules_client_request_id_key', 'invoices_request_family_key'])(
    '23505 on %s (two replays at once) retries once and returns the winner\'s booking',
    async (key) => {
      const message = `duplicate key value violates unique constraint "${key}"`;
      const { run, calls } = book([{ error: { code: '23505', message } }, { data: RESULT }]);
      expect(await run()).toMatchObject({ invoice_id: 'I1' });
      expect(calls).toHaveLength(2);
    },
  );
});

describe('BookingQueries — makeupOriginal / invoiceByRequest', () => {
  it('invoiceByRequest maps the stored row and ignores a request with none', async () => {
    const row = { kind: 'makeup', storage_path: 'r/a.png', mime: 'image/png', size_bytes: 9, source: 'whatsapp', message_id: 'M1' };
    const { db, argsOf } = fakeDb({ invoices: [{ data: row }, { data: null }] });
    const q = new BookingRepo(db, fakePolicy());
    expect(await q.invoiceByRequest('r')).toEqual({
      kind: 'makeup',
      path: 'r/a.png',
      mime: 'image/png',
      size_bytes: 9,
      source: 'whatsapp',
      message_id: 'M1',
    });
    expect(argsOf('invoices', 'eq')).toEqual(['client_request_id', 'r']);
    // Only the first family's row: a group lesson's other families keep their guardian.
    expect(argsOf('invoices', 'is')).toEqual(['guardian_id', null]);
    expect(await q.invoiceByRequest('r')).toBeNull();
  });

  it('makeupOriginal reads the lesson with its rule package and students', async () => {
    const lesson = { id: IDS.missed, status: 'no_show' };
    const { db, argsOf } = fakeDb({ lessons: [{ data: lesson }] });
    expect(await new BookingRepo(db, fakePolicy()).makeupOriginal(IDS.missed)).toEqual(lesson);
    expect(argsOf('lessons', 'eq')).toEqual(['id', IDS.missed]);
  });
});
