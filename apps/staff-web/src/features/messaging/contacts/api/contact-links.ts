import type { ContactsBase } from './contacts-base.schemas';
import type { ContactsSearch } from './contacts-search.schemas';

const pageOf = (base: ContactsBase) =>
  base === 'admin'
    ? ('/admin/contacts/$contactId' as const)
    : ('/sales/contacts/$contactId' as const);

const listOf = (base: ContactsBase) =>
  base === 'admin' ? ('/admin/contacts' as const) : ('/sales/contacts' as const);

/** One contact's page in the app that lists it, with the list it was opened from. */
export const contactLink = (base: ContactsBase, contactId: string, list: ContactsSearch = {}) => ({
  to: pageOf(base),
  params: { contactId },
  search: { list },
});

/** The list, from a contact's page (as it was left) or the import wizard. */
export const contactsListLink = (base: ContactsBase, search: ContactsSearch = {}) => ({
  to: listOf(base),
  search,
});
