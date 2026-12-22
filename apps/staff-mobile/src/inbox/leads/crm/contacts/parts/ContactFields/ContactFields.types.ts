import type { CrmContactValue } from '@ab/shared';

export interface ContactFieldsProps {
  contactId: string;
  values: readonly CrmContactValue[];
  /** contacts.edit: each value edited by its field's kind. */
  editable: boolean;
  /** The detail's server_now: an empty date field opens on the server's today. */
  serverNow: string | null;
}
