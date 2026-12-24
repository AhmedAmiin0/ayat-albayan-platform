import type { BookingRequest } from '@ab/shared';
import type { BookingResult } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { BookingFollowUps } from './booking.follow-ups';
import { BookingInvoices } from '@/modules/teaching/booking/invoice/booking.invoice';
import { FamilyInvoices } from '@/modules/teaching/booking/invoice/family';
import { withInvoice } from './booking.payload';
import type { Prepared } from '@/modules/teaching/booking/plan/booking.planner';
import { BookingRepo } from './booking.repo';

/**
 * `committed` runs once create_booking committed, before anything that may still fail: the package
 * statuses follow the write even when a follow-up throws (the alerts sweep is the crash backstop).
 */
type BookingWrite = {
  req: BookingRequest;
  prepared: Prepared;
  actorId: string;
  committed?: () => Promise<void>;
};

/**
 * The write half of POST /booking: the invoice files are resolved only now, after the plan passed
 * (a clash or a bad lesson never copies a WhatsApp file), then everything goes through the one
 * create_booking transaction; a group lesson's other families' invoices follow on its rule
 * (FamilyInvoices). Then a trial booking moves its students to trial and
 * the teacher hears about it (bell + WhatsApp, R-NOT-03, BookingFollowUps) and the sender is kicked
 * so the confirmations go out now, not at the next tick (it sends only when the gate is open).
 */
@Injectable()
export class BookingWriter {
  constructor(
    private readonly queries: BookingRepo,
    private readonly invoices: BookingInvoices,
    private readonly after: BookingFollowUps,
    private readonly families: FamilyInvoices,
  ) {}

  async write({ req, prepared, actorId, committed }: BookingWrite): Promise<BookingResult> {
    const { phones, families, invoiceMaxBytes: maxBytes, invoiceWaived: waived } = prepared;
    const invoice = await this.invoices.resolve(req, { phones, maxBytes, waived });
    const others = await this.families.resolve(req, { families, maxBytes });
    const result = await this.queries.createBooking(withInvoice(prepared.payload, invoice), actorId);
    await committed?.();
    // The booking is committed: the teacher hears of it even if the family rows fail. That error
    // still reaches the client, whose retry is a replay that stores them and never alerts again.
    try {
      await this.families.store(others, { ruleId: result.rule_id, actorId });
    } finally {
      await this.after.afterBooking({ req, result, actorId });
    }
    return result;
  }

  /**
   * A replay returns the first booking: the idempotent trial status follow-up runs again, and a
   * family invoice the first try failed to store after create_booking is stored now.
   */
  async replayed(done: { req: BookingRequest; result: BookingResult; actorId: string }): Promise<BookingResult> {
    const { rule_id: ruleId, student_ids: studentIds } = done.result;
    await this.families.replayed(done.req, { ruleId, actorId: done.actorId, studentIds });
    await this.after.afterReplay(done);
    return done.result;
  }
}
