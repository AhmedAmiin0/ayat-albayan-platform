import { canTransitionLead } from '@ab/catalog';
import { normalizePhone, readableName } from '@ab/core';
import type { LeadStatus } from '@ab/catalog';
import type { Page } from '@ab/core';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { SalesAssignService } from '@/modules/sales/sales/assign/sales-assign.service';
import {
  JobApplicantsRepo,
  type JobApplicantRow,
} from '@/modules/sales/job-applicants/job-applicants.repo';
import { LeadsRepo, type LeadListFilter, type LeadRow } from './leads.repo';
import type { InboundContact, LeadAction, LeadListRow, NewLead, SavedLead } from './leads.types';

export const invalidTransition = (from: string, to: string) =>
  new ConflictException({ code: 'invalid_transition', from, to });

@Injectable()
export class LeadsService {
  /** Property-injected (the constructor is at the 3-parameter limit); absent in plain unit tests = no assignment. */
  @Optional() @Inject(SalesAssignService) private readonly sales?: SalesAssignService;

  constructor(
    private readonly leads: LeadsRepo,
    private readonly applicants: JobApplicantsRepo,
    private readonly audit: AuditService,
  ) {}

  /**
   * R-LEAD-01: create or update the lead for an inbound contact (called by the Phase 4 webhook).
   * Never changes status/source of an existing lead. Returns null when the phone is a job
   * applicant, so a reclassified number never re-enters the funnel (R-LEAD-04).
   * TODO(R-LEAD-01): should an inbound message reopen a `lost` / `no_reply` lead? Not done.
   */
  async upsertByPhone(c: InboundContact): Promise<LeadRow | null> {
    const phone = normalizePhone(c.phone);
    if (!phone.ok) throw new BadRequestException({ code: 'invalid_phone', reason: phone.reason });
    if (await this.applicants.findByPhone(phone.e164)) return null;
    const contact = { name: readableName(c.name), at: c.at ?? new Date() };
    const existing = await this.leads.findByPhone(phone.e164);
    if (existing) return this.touch(existing, contact);
    const { lead, created } = await this.insertOnce({
      phone_e164: phone.e164,
      name: contact.name,
      source: c.source,
      last_inbound_at: contact.at.toISOString(),
    });
    return created ? lead : this.touch(lead, contact);
  }

  /**
   * The number of a chat the academy started, saved by staff; null for a job applicant. An
   * existing lead is answered as it is: a save is not a message, so last_inbound_at never moves.
   */
  async saveOnce(row: NewLead): Promise<SavedLead | null> {
    return (await this.applicants.findByPhone(row.phone_e164)) ? null : this.insertOnce(row);
  }

  /** One lead per phone whoever writes first; only the lead created here gets a salesperson. */
  private async insertOnce(row: NewLead): Promise<SavedLead> {
    try {
      const lead = await this.leads.insert(row);
      return { lead: (await this.sales?.autoAssign(lead)) ?? lead, created: true };
    } catch (e) {
      const lost = e instanceof ConflictException;
      const winner = lost ? await this.leads.findByPhone(row.phone_e164) : null;
      if (!winner) throw e;
      return { lead: winner, created: false };
    }
  }

  private touch(lead: LeadRow, c: { name: string | null; at: Date }): Promise<LeadRow> {
    // Webhooks can arrive out of order: last_inbound_at only moves forward.
    const prev = lead.last_inbound_at ? Date.parse(lead.last_inbound_at) : 0;
    return this.leads.update(lead.id, {
      last_inbound_at: new Date(Math.max(prev, c.at.getTime())).toISOString(),
      name: lead.name ?? c.name,
    });
  }

  async list(f: LeadListFilter): Promise<Page<LeadListRow>> {
    const { items, total } = await this.leads.list(f);
    const ids = [...new Set(items.flatMap((l) => (l.assigned_to ? [l.assigned_to] : [])))];
    const names = this.sales ? await this.sales.names(ids) : new Map<string, string>();
    const views = items.map((l) => ({
      ...l,
      assigned_to_name: l.assigned_to ? (names.get(l.assigned_to) ?? null) : null,
    }));
    return { items: views, total, page: f.page, pageSize: f.pageSize };
  }

  /** PATCH status through the LeadStateMachine; audited (R-NFR-03). */
  async changeStatus({ id, actorId, to }: LeadAction & { to: LeadStatus }): Promise<LeadRow> {
    const lead = await this.leads.findById(id);
    if (!lead) throw new NotFoundException();
    if (!canTransitionLead(lead.status, to)) throw invalidTransition(lead.status, to);
    const moved = await this.leads.moveStatus({ id, from: lead.status, to });
    if (!moved) throw invalidTransition(lead.status, to); // changed concurrently
    await this.audit.record({
      actorId,
      entity: 'leads',
      entityId: id,
      action: 'status_change',
      before: { status: lead.status },
      after: { status: to },
    });
    return moved;
  }

  /**
   * R-LEAD-04: move a lead into job_applicants in one action. The lead row is deleted so it is
   * never counted in the funnel; the audit row keeps the full lead snapshot and the link
   * (from_lead_id is nulled by its FK on delete).
   * ponytail: three writes without a transaction, ordered so a retry converges (existing
   * applicant reused, audit before delete). Move into a Postgres RPC if partial failures show up.
   */
  async reclassify({ id, actorId }: LeadAction): Promise<JobApplicantRow> {
    const lead = await this.leads.findById(id);
    if (!lead) throw new NotFoundException();
    const applicant =
      (await this.applicants.findByPhone(lead.phone_e164)) ??
      (await this.applicants.insert({
        phone_e164: lead.phone_e164,
        name: lead.name,
        from_lead_id: lead.id,
        created_by: actorId,
      }));
    await this.audit.record({
      actorId,
      entity: 'leads',
      entityId: lead.id,
      action: 'reclassify_to_job_applicant',
      before: lead,
      after: { job_applicant_id: applicant.id },
    });
    await this.leads.remove(lead.id);
    return applicant;
  }
}
