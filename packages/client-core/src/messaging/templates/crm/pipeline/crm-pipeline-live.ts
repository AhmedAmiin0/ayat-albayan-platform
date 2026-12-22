import type { EventKind } from '@ab/shared';
import { z } from 'zod';
import { crmPipelineKeys as keys } from './crm-pipeline.keys';

const KINDS = [
  'lead.status_changed',
  'conversation.assigned',
] as const satisfies readonly EventKind[];
const kindSchema = z.enum(KINDS);
type Kind = z.infer<typeof kindSchema>;

/** One payload schema per kind (ids and statuses only); anything else refreshes nothing. */
const PAYLOADS: Readonly<Record<Kind, z.ZodType>> = {
  'lead.status_changed': z.looseObject({ lead_id: z.uuid() }),
  'conversation.assigned': z.looseObject({ conversation_id: z.uuid() }),
};

const liveSchema = z.object({ kind: kindSchema, payload: z.unknown() });

/**
 * THE map from an event to the pipeline reads it makes stale (rule 20): a lead's new status moves
 * its card, a chat's new owner changes a card's owner and the «عملائي» counts. Installed phones
 * ignore any other kind, an unknown one included.
 */
export function crmPipelineStaleKeys(payload: unknown): (readonly unknown[])[] {
  const event = liveSchema.safeParse(payload);
  if (!event.success) return [];
  return PAYLOADS[event.data.kind].safeParse(event.data.payload).success ? [keys.all()] : [];
}
