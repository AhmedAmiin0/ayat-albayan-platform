import { router } from 'expo-router';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useTreeBase } from '@/core/nav/tree-base';
import { contactsHref } from '@/inbox/leads/crm/contacts/contact-links';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import type { ContactsMenuProps } from './ContactsMenu.types';

const M = t.crm.contacts.phone.menu;

/** The list's other screens, each only with its key. */
export function useContactsMenu({ onSelect }: ContactsMenuProps) {
  const access = useContactsAccess();
  const base = useTreeBase();
  const [open, setOpen] = useState(false);
  const go = (rest: string) => {
    setOpen(false);
    router.push(contactsHref(base, rest));
  };
  const rows = [
    { key: 'new', title: M.create, shown: access.can('contacts.edit'), press: () => go('/new') },
    {
      key: 'import',
      title: M.import,
      shown: access.can('contacts.import'),
      press: () => go('/import'),
    },
    { key: 'tags', title: M.tags, shown: access.can('tags.manage'), press: () => go('/tags') },
    {
      key: 'fields',
      title: M.fields,
      shown: access.can('fields.manage'),
      press: () => go('/fields'),
    },
    {
      key: 'select',
      title: M.select,
      shown: true,
      press: () => {
        setOpen(false);
        onSelect();
      },
    },
  ];
  return {
    open,
    show: () => setOpen(true),
    close: () => setOpen(false),
    rows: rows.filter((r) => r.shown),
  };
}
