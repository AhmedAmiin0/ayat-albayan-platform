import type { CrmHandle } from '@ab/shared';

/** The form's boxes as typed. */
export interface ContactDraft {
  name: string;
  phone: string;
  instagram: string;
  messenger: string;
}

/** What the form would send, and why it cannot yet. */
export interface DraftCheck {
  errors: string[];
  create: { name: string | undefined; phone: string | undefined; handles: CrmHandle[] };
}
