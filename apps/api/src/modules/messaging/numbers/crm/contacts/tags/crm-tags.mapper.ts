import { crmTagSchema, type CrmTag, type CrmTagPatch } from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import type { CrmTagRecord, CrmTagUpdate } from '@/modules/messaging/numbers/crm/contacts/store';

export const toTag = (r: CrmTagRecord): CrmTag =>
  asResponse(crmTagSchema, {
    id: r.id,
    name: r.name,
    color: r.color,
    archived: r.archived_at !== null,
    contacts: r.contacts,
  });

/** Archiving stamps the server's time; un-archiving clears it. */
export const tagUpdateOf = (patch: Partial<CrmTagPatch>, now: string): CrmTagUpdate => ({
  ...(patch.name === undefined ? {} : { name: patch.name }),
  ...(patch.color === undefined ? {} : { color: patch.color }),
  ...(patch.archived === undefined ? {} : { archived_at: patch.archived ? now : null }),
});
