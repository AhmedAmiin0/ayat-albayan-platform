import { ApiError, crmContactQuery } from '@ab/client-core';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import type { CrmContactDetail } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { backWithin, pushInTab } from '@/core/nav/back-within';
import { useTreeBase } from '@/core/nav/tree-base';
import { contactCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { contactsHref } from '@/inbox/leads/crm/contacts/contact-links';
import { useContactsAccess } from '@/inbox/leads/crm/contacts/use-contacts-access';
import { contactView } from './contact-view';
import type { ContactWaitState } from './ContactWait/ContactWait.types';

/** The API's 404 (gone, or not ours to see); anything else may work on a retry. */
const isMissing = (error: unknown): boolean => error instanceof ApiError && error.status === 404;

const failureOf = (error: unknown): ContactWaitState => (isMissing(error) ? 'missing' : 'failed');

/** Nothing from the cache without the switch and key, nor once the API says 404. */
const shownOf = (read: boolean, query: { data: CrmContactDetail | undefined; error: unknown }) =>
  read && !isMissing(query.error) ? query.data : undefined;

const waitOf = (read: boolean, error: unknown): ContactWaitState => {
  if (!read) return 'off';
  return error === null ? 'loading' : failureOf(error);
};

/**
 * One contact: read with contacts.read only, its parts editable with contacts.edit. Nothing is
 * drawn from the cache once the switch or the key is gone, and a 404 replaces a cached copy.
 */
export function useContactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const access = useContactsAccess();
  const base = useTreeBase();
  const query = useQuery({ ...crmContactQuery(contactCalls, id), enabled: access.read });
  const shown = shownOf(access.read, query);
  const view = shown ? contactView(shown, base, (href: Href) => router.push(href)) : null;
  const editable = access.can('contacts.edit');
  return {
    back: () => backWithin(contactsHref(base)),
    title: view?.name ?? t.crm.contacts.phone.contact.title,
    wait: waitOf(access.read, query.error),
    retry: () => void query.refetch(),
    view,
    editable,
    canEdit: editable && view !== null,
    canCreateTag: access.can('tags.manage'),
    edit: () => router.push(contactsHref(base, `/${id}/edit`)),
    go: pushInTab,
  };
}
