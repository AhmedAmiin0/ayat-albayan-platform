import type { CrmContactRowParts } from '@/modules/messaging/numbers/crm/contacts/access';
import type { CrmContactPageRow } from '@/modules/messaging/numbers/crm/contacts/store';

/** crm_contacts_page's row as the shared row builder reads it. */
export const pageParts = (r: CrmContactPageRow): CrmContactRowParts => ({
  id: r.contact_id,
  display_name: r.display_name,
  links: { lead_id: r.lead_id, guardian_id: r.guardian_id, teacher_id: r.teacher_id },
  phones: r.phones,
  handles: r.handles,
  tag_ids: r.tag_ids,
  stage: r.stage,
  student_code: r.student_code,
  owner_id: r.owner_id,
  last_contact_at: r.last_contact_at,
});
