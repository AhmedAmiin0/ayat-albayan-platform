import { backWithin } from '@/core/nav/back-within';
import { useTreeBase } from '@/core/nav/tree-base';
import { contactsHref } from './contact-links';
import type { CatalogScreenBase } from './contacts.types';
import { useContactsAccess } from './use-contacts-access';

/** The viewer's contacts access and the way back to the list, in this tree (admin or sales). */
export function useCatalogScreen(): CatalogScreenBase {
  const access = useContactsAccess();
  const base = useTreeBase();
  return { access, back: () => backWithin(contactsHref(base)) };
}
