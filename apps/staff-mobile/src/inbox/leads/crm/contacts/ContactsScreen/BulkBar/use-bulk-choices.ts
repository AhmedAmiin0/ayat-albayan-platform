import { crmTagsQuery } from '@ab/client-core';
import type { CrmContactRow } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/mobile-kit';
import { listsOf, useChatLists } from '@/inbox/lists/lib/use-chat-lists';
import { useSalesPeople } from '@/inbox/leads/detail/use-sales-people';
import { catalogCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { nameOf } from '@/inbox/leads/crm/contacts/contact-words';
import type { FilterPill } from '@ab/mobile-kit';
import type { ContactsAccess } from '@/inbox/leads/crm/contacts/contacts.types';
import type { BulkKind } from './BulkBar.types';

/** The assign sheet's no-owner choice: hands the chats back (inbox.assign). */
export const NOBODY = 'nobody';

const B = t.crm.contacts.phone.bulk;

interface ChoicesInput {
  access: ContactsAccess;
  open: BulkKind | null;
  selected: readonly CrmContactRow[];
}

/** Me with inbox.claim (only the chats nobody holds); colleagues and nobody with inbox.assign. */
function assignChoices(
  access: ContactsAccess,
  people: readonly FilterPill<string>[],
): FilterPill<string>[] {
  const me = access.me;
  const mine = me !== null && access.can('inbox.claim') ? [{ value: me, label: B.toMe }] : [];
  const team = access.can('inbox.assign')
    ? [...people.filter((p) => p.value !== me), { value: NOBODY, label: B.toNobody }]
    : [];
  return [...mine, ...team];
}

/** Each sheet's choices, read only while that sheet is open. */
export function useBulkChoices({ access, open, selected }: ChoicesInput) {
  const tags = useQuery({
    ...crmTagsQuery(catalogCalls),
    enabled: open === 'tag' || open === 'untag',
  }).data?.items;
  const lists = useChatLists(open === 'list' && access.can('inbox.lists')).data;
  const people = useSalesPeople(open === 'assign' && access.can('inbox.assign')).people;
  const live = (tags ?? []).filter((tag) => !tag.archived);
  return {
    tag: live.map((tag) => ({ value: tag.id, label: tag.name })),
    untag: live.map((tag) => ({ value: tag.id, label: tag.name })),
    list: listsOf(lists).map((list) => ({ value: list.id, label: list.name })),
    assign: assignChoices(
      access,
      people.map((p) => ({ value: p.id, label: p.name })),
    ),
    merge: selected.map((row) => ({ value: row.id, label: nameOf(row) })),
  } satisfies Record<BulkKind, FilterPill<string>[]>;
}
