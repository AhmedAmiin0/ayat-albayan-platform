import type { CrmContactDetail } from '@ab/shared';

export interface ContactTagsProps {
  contact: CrmContactDetail;
  /** contacts.edit: add and remove; a new tag inline also needs tags.manage. */
  editable: boolean;
}
