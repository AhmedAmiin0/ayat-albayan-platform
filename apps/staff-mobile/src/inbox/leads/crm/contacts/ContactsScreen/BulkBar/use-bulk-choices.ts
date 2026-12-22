import { crmTagsQuery } from '@ab/client-core';
import type { CrmContactRow } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t, type FilterPill } from '@ab/mobile-kit';
import { listsOf, useChatLists } from '@/inbox/lists/lib/use-chat-lists';
import { catalogCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { nameOf, reachText } from '@/inbox/leads/crm/contacts/contact-words';
import type { ContactsAccess } from '@/inbox/leads/crm/contacts/contacts.types';
import { useContactPeople } from '@/inbox/leads/crm/contacts/use-contact-people';
import type { BulkKind } from './BulkBar.types';

/** The assign sheet's no-owner choice: hands the chats back (inbox.assign). */
export const NOBODY = 'nobody';

const B = t.crm.contacts.phone.bulk;

interface ChoicesInput {
  access: ContactsAccess;
  open: BulkKind | null;
  selected: readonly CrmContactRow[];
}

interface Person {
  id: string;
  name: string;
}

/**
 * «إليّ» with inbox.claim or inbox.assign; colleagues and nobody with inbox.assign only
 * (docs/77 contacts plan «Keys», review 2.5).
 */
function assignChoices(access: ContactsAccess, people: readonly Person[]): FilterPill<string>[] {
  const assigns = access.can('inbox.assign');
  const mayTake = assigns || access.can('inbox.claim');
  const mine = mayTake && access.me !== null ? [{ value: access.me, label: B.toMe }] : [];
  const team = people
    .filter((p) => p.id !== access.me)
    .map((p) => ({ value: p.id, label: p.name }));
  return [...mine, ...(assigns ? [...team, { value: NOBODY, label: B.toNobody }] : [])];
}

/** Two people of one name are told apart by the masked number, as on the web board. */
const mergeChoice = (row: CrmContactRow): FilterPill<string> => ({
  value: row.id,
  label: `${nameOf(row)} · ${reachText(row)}`,
});

/** Each sheet's choices, read only while that sheet is open. */
export function useBulkChoices({ access, open, selected }: ChoicesInput) {
  const tags = useQuery({
    ...crmTagsQuery(catalogCalls),
    enabled: open === 'tag' || open === 'untag',
  }).data?.items;
  const lists = useChatLists(open === 'list' && access.can('inbox.lists')).data;
  const people = useContactPeople(open === 'assign' && access.can('inbox.assign'));
  const live = (tags ?? []).filter((tag) => !tag.archived);
  return {
    tag: live.map((tag) => ({ value: tag.id, label: tag.name })),
    untag: live.map((tag) => ({ value: tag.id, label: tag.name })),
    list: listsOf(lists).map((list) => ({ value: list.id, label: list.name })),
    assign: assignChoices(access, people),
    merge: selected.map(mergeChoice),
  } satisfies Record<BulkKind, FilterPill<string>[]>;
}
