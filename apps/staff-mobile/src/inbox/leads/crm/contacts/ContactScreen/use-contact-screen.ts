import { crmContactQuery } from '@ab/client-core';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { useTreeBase } from '@/core/nav/tree-base';
import { contactCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { contactsHref } from '@/inbox/leads/crm/contacts/contact-links';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { contactView } from './contact-view';

const waitOf = (read: boolean, failed: boolean) => {
  if (!read) return 'off' as const;
  return failed ? ('failed' as const) : ('loading' as const);
};

/** One contact: read with contacts.read only, its parts editable with contacts.edit. */
export function useContactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const access = useContactsAccess();
  const base = useTreeBase();
  const query = useQuery({ ...crmContactQuery(contactCalls, id), enabled: access.read });
  const go = (href: Href) => router.push(href);
  const view = query.data ? contactView(query.data, base, go) : null;
  const editable = access.can('contacts.edit');
  return {
    back: () => backWithin(contactsHref(base)),
    title: view?.name ?? t.crm.contacts.phone.contact.title,
    wait: waitOf(access.read, query.isError),
    retry: () => void query.refetch(),
    view,
    editable,
    canEdit: editable && view !== null,
    canCreateTag: access.can('tags.manage'),
    edit: () => router.push(contactsHref(base, `/${id}/edit`)),
    go,
  };
}
