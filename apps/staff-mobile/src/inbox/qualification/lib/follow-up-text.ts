import { FOLLOW_UP_STATUSES } from '@ab/shared';
import type { ClockCycle } from '@ab/time';
import { whenIn } from '@/core/lib/clock';
import { t } from '@ab/mobile-kit';
import type { LeadProfile } from './queries';

const statuses: readonly string[] = FOLLOW_UP_STATUSES;
const f = t.followUps;
const NOTES = {
  queued: f.queued,
  waiting_template: f.waitingTemplate,
  no_slots: f.noSlots,
} as const;

/** The held reason, else when the next one is due. */
function dueLine(lead: LeadProfile, at: { tz: string; cycle: ClockCycle }): string {
  if (lead.follow_up_note) return NOTES[lead.follow_up_note];
  const next = lead.next_follow_up_at;
  return next ? f.next.replace('{time}', whenIn(new Date(next), at.tz, at.cycle)) : f.none;
}

/** R-LEAD-05: who paused it, why the due one is held, else when it is due in the device zone. */
export function followUpLines(
  lead: LeadProfile,
  total: number | undefined,
  at: { tz: string; cycle: ClockCycle },
): string[] {
  if (lead.follow_up_paused)
    return [lead.follow_up_paused_by === 'lead' ? f.pausedByLead : f.paused];
  if (!statuses.includes(lead.status)) return [f.none];
  return [dueLine(lead, at), ...stageLines(lead.follow_up_stage ?? 0, total)];
}

/** «stage n of total» once a follow-up went out and the sequence length is known. */
function stageLines(stage: number, total: number | undefined): string[] {
  return stage > 0 && total
    ? [f.stage.replace('{n}', String(stage)).replace('{total}', String(total))]
    : [];
}
