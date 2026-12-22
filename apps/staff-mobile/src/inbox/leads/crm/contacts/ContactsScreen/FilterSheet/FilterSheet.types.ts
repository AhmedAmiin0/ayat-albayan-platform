import type { CrmContactFilters, CrmField, CrmTag } from '@ab/shared';

export interface FilterSheetProps {
  open: boolean;
  /** The list's filters when the sheet opened; the sheet edits a copy. */
  filters: CrmContactFilters;
  onApply: (filters: CrmContactFilters) => void;
  onClose: () => void;
  /** The list's server_now: an empty date value opens on the server's today. */
  serverNow: string | null;
}

/** What the sheet's pickers are built from. */
export interface GroupsInput {
  draft: CrmContactFilters;
  set: (patch: Partial<CrmContactFilters>) => void;
  tags: readonly CrmTag[];
  fields: readonly CrmField[];
  people: readonly { id: string; name: string }[];
  me: string | null;
}
