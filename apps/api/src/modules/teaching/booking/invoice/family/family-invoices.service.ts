import { bookingKindOf } from '@ab/schedule';
import type { BookingRequest } from '@ab/shared';
import { uploadMaxBytes } from '@ab/settings';
import { HttpStatus, Injectable } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import type { InvoiceRow } from '@/modules/teaching/booking/core/booking.mapper';
import { BookingParties, type Resolved } from '@/modules/teaching/booking/core/booking.parties';
import { BookingInvoices } from '@/modules/teaching/booking/invoice/booking.invoice';
import type { ChatMessages } from '@/modules/teaching/booking/invoice/booking.invoice.types';
import { forFamily } from './family-error';
import { invoicePlan } from './family-invoices.plan';
import { FamilyInvoicesRepo } from './family-invoices.repo';
import type {
  FamilyFiles,
  FamilyInvoiceJob,
  FamilyInvoiceRow,
  ReplayAt,
  StoreAt,
} from './family-invoices.types';

interface FileAt {
  requestId: string;
  kind: InvoiceRow['kind'];
  maxBytes: number;
  messages: ChatMessages;
}

const requestIdOf = (req: BookingRequest): string => {
  if (!req.clientRequestId) throw httpError(HttpStatus.BAD_REQUEST, 'request_id_required');
  return req.clientRequestId;
};
const asks = (req: BookingRequest): boolean =>
  bookingKindOf(req) !== 'trial' && (req.familyInvoices?.length ?? 0) > 0;
/** The body's family entries of students the replayed booking holds; the rest are dropped. */
const bookedOnly = (req: BookingRequest, booked: ReadonlySet<string>): BookingRequest => {
  const familyInvoices = req.familyInvoices?.filter((f) => booked.has(f.studentId));
  return { ...req, familyInvoices };
};
/**
 * The members both the retried body and the replayed booking hold, in the body's order (so the
 * first family stays the booking's), with only their family entries.
 */
const sameLesson = (req: BookingRequest, who: Resolved, booked: ReadonlySet<string>) => {
  const members = who.members.filter((m) => booked.has(m.studentId));
  const kept = new Set(members.map((m) => m.studentId));
  return {
    req: { ...req, familyInvoices: req.familyInvoices?.filter((f) => kept.has(f.studentId)) },
    who: { ...who, members },
  };
};

/**
 * The invoices of a group lesson's other families (R-PAY-03): each file is resolved like
 * `invoice` (BookingInvoices.file, from that family's own chat only) before create_booking, so a
 * bad file books nothing; the rows are stored once the rule exists. A replay copies nothing twice.
 */
@Injectable()
export class FamilyInvoices {
  constructor(
    private readonly invoices: BookingInvoices,
    private readonly repo: FamilyInvoicesRepo,
    private readonly parties: BookingParties,
    private readonly settings: BookingSettings,
  ) {}

  /** The files of the families this request has not stored yet; none for one family. */
  async resolve(req: BookingRequest, files: FamilyFiles): Promise<FamilyInvoiceRow[]> {
    const kind = bookingKindOf(req);
    if (kind === 'trial' || files.families.length === 0) return [];
    const requestId = requestIdOf(req);
    const stored = new Set(await this.repo.storedFamilies(requestId));
    const todo = files.families.filter((f) => !stored.has(f.guardianId));
    // Every chat file's message in one read, then each family's own copy in parallel (five at
    // most). An uncached file's setPath stays one write each: its path exists only after its own
    // upload, and one update cannot set a different path per row.
    const messages = await this.invoices.chatMessages(todo.map((f) => f.invoice));
    const at = { requestId, kind, maxBytes: files.maxBytes, messages };
    return Promise.all(todo.map((f) => this.row(f, at)));
  }

  async store(rows: readonly FamilyInvoiceRow[], at: StoreAt): Promise<void> {
    await this.repo.insert(rows.map((r) => ({ ...r, rule_id: at.ruleId, created_by: at.actorId })));
  }

  /**
   * A replay of a booking whose family rows failed after create_booking: stores the missing ones on
   * the replayed rule. A body with no other family reads nothing; one on the lead path never
   * booked (invoice_family), so a replay is always of existing students. A retried draft may name a
   * family the first try never booked: only the replayed booking's students keep their receipt.
   */
  async replayed(body: BookingRequest, at: ReplayAt): Promise<void> {
    const booked = new Set(at.studentIds);
    const asked = bookedOnly(body, booked);
    if (!asks(asked)) return;
    const { req, who } = sameLesson(asked, await this.parties.resolve(asked), booked);
    const { families } = invoicePlan({ req, who, lead: null, required: false });
    const maxBytes = uploadMaxBytes(await this.settings.read());
    await this.store(await this.resolve(req, { families, maxBytes }), at);
  }

  private async row(family: FamilyInvoiceJob, at: FileAt): Promise<FamilyInvoiceRow> {
    const scope = { ...at, phones: family.phones };
    try {
      const { path, ...file } = await this.invoices.file(family.invoice, scope);
      const row = { storage_path: path, client_request_id: at.requestId };
      return { ...file, ...row, guardian_id: family.guardianId };
    } catch (e) {
      throw forFamily(e, family.studentId);
    }
  }
}
