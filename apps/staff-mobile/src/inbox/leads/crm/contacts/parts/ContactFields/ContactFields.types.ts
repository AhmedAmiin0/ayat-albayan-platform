import type { CrmContactValue } from '@ab/shared';

export interface ContactFieldsProps {
  contactId: string;
  values: readonly CrmContactValue[];
  /** contacts.edit: each value edited by its field's kind. */
  editable: boolean;
}
