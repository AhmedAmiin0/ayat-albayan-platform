import type { Json } from '@ab/db';
import {
  nextFollowUpAt,
  RULE_TIMING_SCHEMAS,
  type LeadFollowUp,
  type LeadQualificationPatch,
} from '@ab/shared';
import { SETTING_DEFAULTS } from '@ab/settings';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { AuditService } from '@/common/audit/audit.service';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { LeadsRepo, type LeadRow } from './leads.repo';

interface LeadPatch<T> {
  id: string;
  patch: T;
  actorId: string;
}

const jsonObject = z.record(z.string(), z.custom<Json>());

/** L1 merge: sent keys overwrite, null clears, keys not sent stay (R-LEAD-03). */
export function mergeQualification(
  current: Json,
  patch: LeadQualificationPatch,
): Record<string, Json> {
  const stored = jsonObject.safeParse(current);
  const base = stored.success ? stored.data : {};
  const merged: Record<string, Json | undefined> = { ...base, ...patch };
  return Object.fromEntries(
    Object.entries(merged).filter((e): e is [string, Json] => e[1] !== null && e[1] !== undefined),
  );
}

/**
 * L1/L2 (docs/12 §4): the in-thread qualification form and the per-lead follow-up pause. Audited.
 */
@Injectable()
export class LeadProfileService {
  private readonly log = new Logger(LeadProfileService.name);

  constructor(
    private readonly leads: LeadsRepo,
    private readonly policy: NotificationPolicy,
    private readonly audit: AuditService,
  ) {}

  async qualification({ id, patch, actorId }: LeadPatch<LeadQualificationPatch>): Promise<LeadRow> {
    const lead = await this.find(id);
    const qualification = mergeQualification(lead.qualification, patch);
    const updated = await this.leads.update(id, { qualification });
    await this.record({
      lead: updated,
      action: 'qualification_update',
      before: { qualification: lead.qualification },
      actorId,
    });
    return updated;
  }

  /** R-LEAD-05: pause clears next_follow_up_at, resume recomputes it from follow_up_slots. */
  async followUp({ id, patch, actorId }: LeadPatch<LeadFollowUp>): Promise<LeadRow> {
    const lead = await this.find(id);
    const hours = await this.followUpHours();
    const next = nextFollowUpAt({ ...lead, follow_up_paused: patch.paused }, hours);
    const updated = await this.leads.update(id, {
      follow_up_paused: patch.paused,
      follow_up_paused_by: patch.paused ? 'admin' : null,
      next_follow_up_at: next ? next.toISOString() : null,
    });
    await this.record({
      lead: updated,
      action: 'follow_up_pause',
      before: { follow_up_paused: lead.follow_up_paused },
      actorId,
    });
    return updated;
  }

  /**
   * The follow_up_slots rule's hours (legacy: settings.follow_up_hours). Only shown on the lead,
   * never a send: an unreadable rule falls back to the registry default (logged) instead of failing
   * the request.
   */
  private async followUpHours(): Promise<readonly number[]> {
    const { timing } = await this.policy.rule('follow_up_slots');
    const parsed = RULE_TIMING_SCHEMAS.follow_up_slots.safeParse(timing);
    if (parsed.success) return parsed.data.hours;
    this.log.warn('follow_up_slots timing unread: the next follow-up shown uses the default hours');
    return SETTING_DEFAULTS.follow_up_hours;
  }

  private async find(id: string): Promise<LeadRow> {
    const lead = await this.leads.findById(id);
    if (!lead) throw new NotFoundException();
    return lead;
  }

  private record(input: {
    lead: LeadRow;
    action: string;
    before: Json;
    actorId: string;
  }): Promise<void> {
    const after =
      input.action === 'qualification_update'
        ? { qualification: input.lead.qualification }
        : {
            follow_up_paused: input.lead.follow_up_paused,
            next_follow_up_at: input.lead.next_follow_up_at,
          };
    return this.audit.record({
      actorId: input.actorId,
      entity: 'leads',
      entityId: input.lead.id,
      action: input.action,
      before: input.before,
      after,
    });
  }
}
