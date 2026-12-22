import type { CrmContactDetail } from '@ab/shared';

export interface ContactFieldsProps {
  contact: CrmContactDetail;
  /** contacts.edit: each value is set in its kind's control. */
  editable: boolean;
}
