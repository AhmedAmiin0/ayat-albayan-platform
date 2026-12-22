export interface ContactTagsProps {
  /** The contact and the tags it holds. */
  contactId: string;
  tagIds: readonly string[];
  /** contacts.edit: add and remove. */
  editable: boolean;
  /** tags.manage: a new tag inline. */
  canCreate: boolean;
}
