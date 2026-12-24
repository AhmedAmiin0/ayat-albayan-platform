import type { Permission } from '@ab/catalog';

const CONTACTS_KEYS: readonly Permission[] = [
  'contacts.read',
  'contacts.import',
  'tags.manage',
  'fields.manage',
];

const isContactsKey = (key: Permission): boolean => CONTACTS_KEYS.includes(key);

/**
 * The nav's `can` with the contacts section switched: while crm_contacts_enabled is off no
 * contacts entry shows, whatever the keys say; every other entry is untouched.
 */
export const contactsNavCan =
  (can: (key: Permission) => boolean, on: boolean) =>
  (key: Permission): boolean =>
    can(key) && (on || !isContactsKey(key));
