import type { Permission } from '@ab/catalog';
import type { CrmContactLinkIds, CrmSkipReason } from '@ab/shared';
import type { CrmVisibleRow } from '@/modules/messaging/numbers/crm/contacts/store';

/** Who asks the contacts: only the admin and sales base roles; a teacher never gets here. */
export interface CrmContactsViewer {
  id: string;
  role: 'admin' | 'sales';
  keys: readonly Permission[];
}

/** The ids of a request split by the one visibility check: seen rows, and the rest not found. */
export interface CrmSeenSplit {
  seen: CrmVisibleRow[];
  skipped: { id: string; reason: CrmSkipReason }[];
}

/** What a list row is built from: the page RPC's row, or the detail's reads. */
export interface CrmContactRowParts {
  id: string;
  display_name: string | null;
  links: CrmContactLinkIds;
  phones: string[];
  handles: unknown;
  tag_ids: string[];
  stage: string | null;
  student_code: string | null;
  owner_id: string | null;
  last_contact_at: string | null;
}
