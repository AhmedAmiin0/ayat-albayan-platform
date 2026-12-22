import type { ContactsBase } from './contacts-base.schemas';

const pageOf = (base: ContactsBase) =>
  base === 'admin'
    ? ('/admin/contacts/$contactId' as const)
    : ('/sales/contacts/$contactId' as const);

/** One contact's page in the app that lists it. */
export const contactLink = (base: ContactsBase, contactId: string) => ({
  to: pageOf(base),
  params: { contactId },
});

/** The list, from a contact's page or the import wizard. */
export const contactsListLink = (base: ContactsBase) =>
  base === 'admin' ? ({ to: '/admin/contacts' } as const) : ({ to: '/sales/contacts' } as const);
