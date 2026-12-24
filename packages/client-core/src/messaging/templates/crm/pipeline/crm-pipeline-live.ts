import type { EventKind } from '@ab/shared';
import { z } from 'zod';
import { crmPipelineKeys as keys } from './crm-pipeline.keys';

const KINDS = [
  'lead.status_changed',
  'conversation.assigned',
  'deal.stage_changed',
  'contact.updated',
  'contact.merged',
] as const satisfies readonly EventKind[];
const kindSchema = z.enum(KINDS);
type Kind = z.infer<typeof kindSchema>;

/** One payload schema per kind (ids and statuses only) and the reads it makes stale. */
const PAYLOADS: Readonly<Record<Kind, z.ZodType>> = {
  'lead.status_changed': z.looseObject({ lead_id: z.uuid() }),
  'conversation.assigned': z.looseObject({ conversation_id: z.uuid() }),
  'deal.stage_changed': z.looseObject({ deal_id: z.uuid() }),
  'contact.updated': z.looseObject({ contact_id: z.uuid() }),
  'contact.merged': z.looseObject({ contact_id: z.uuid() }),
};
const STALE: Readonly<Record<Kind, () => readonly unknown[]>> = {
  'lead.status_changed': keys.all,
  'conversation.assigned': keys.all,
  'deal.stage_changed': keys.deals,
  'contact.updated': keys.deals,
  'contact.merged': keys.deals,
};

const liveSchema = z.object({ kind: kindSchema, payload: z.unknown() });

/**
 * THE map from an event to the pipeline reads it makes stale (rule 20): a lead's new status moves
 * its card, a chat's new owner changes a card's owner and the «mine» counts; a deal's new stage,
 * a contact's change or merge touch only the deal reads. Installed phones ignore any other kind,
 * an unknown one included.
 */
export function crmPipelineStaleKeys(payload: unknown): (readonly unknown[])[] {
  const event = liveSchema.safeParse(payload);
  if (!event.success) return [];
  const kind = event.data.kind;
  return PAYLOADS[kind].safeParse(event.data.payload).success ? [STALE[kind]()] : [];
}
