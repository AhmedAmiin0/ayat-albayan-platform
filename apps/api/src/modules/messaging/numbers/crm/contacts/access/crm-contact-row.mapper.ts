import type { ConversationChannel } from '@ab/catalog';
import {
  contactType,
  crmContactRowSchema,
  crmContactStageSchema,
  crmHandleSchema,
  type CrmContactRow,
  type CrmHandle,
} from '@ab/shared';
import { z } from 'zod';
import { asResponse } from '@/common/http/returns';
import { personOf } from '@/modules/messaging/numbers/crm/inbox/access';
import type { CrmContactRowParts } from './access.types';

/** A stored value this API did not write reads as nothing, never a 500. */
const stageOf = crmContactStageSchema.nullable().catch(null);
const handlesOf = z.array(crmHandleSchema).catch([]);

/** WhatsApp while it has a number, then each handle's channel once. */
const channelsOf = (phones: readonly string[], handles: readonly CrmHandle[]) => [
  ...new Set<ConversationChannel>([
    ...(phones.length > 0 ? ['whatsapp' as const] : []),
    ...handles.map((h) => h.channel),
  ]),
];

/** One person as the list shows them; the type follows the links (guardian > teacher > lead). */
export function toContactRow(
  parts: CrmContactRowParts,
  people: ReadonlyMap<string, string>,
): CrmContactRow {
  const handles = handlesOf.parse(parts.handles);
  return asResponse(crmContactRowSchema, {
    id: parts.id,
    name: parts.display_name,
    type: contactType(parts.links),
    links: parts.links,
    phones: parts.phones,
    handles,
    channels: channelsOf(parts.phones, handles),
    stage: stageOf.parse(parts.stage),
    student_code: parts.student_code,
    tag_ids: parts.tag_ids,
    owner: personOf(parts.owner_id, people),
    last_contact_at: parts.last_contact_at,
  });
}
