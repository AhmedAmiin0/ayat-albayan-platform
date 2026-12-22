import type { Permission } from '@ab/catalog';

/** What the signed-in person may do in the contacts section. */
export interface ContactsAccess {
  /** crm_contacts_enabled. */
  on: boolean;
  /** The switch is on and the viewer holds contacts.read. */
  read: boolean;
  /** The switch is on and the viewer holds the key. */
  can: (key: Permission) => boolean;
  me: string | null;
}

/** One choice of a picker sheet. */
export interface PickChoice {
  value: string;
  label: string;
}

/** What every catalogue screen (tags, fields, import) starts from. */
export interface CatalogScreenBase {
  access: ContactsAccess;
  back: () => void;
}
