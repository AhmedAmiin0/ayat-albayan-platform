import { crmTagsQuery } from '@ab/client-core';
import type { CrmContactRow } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t, type FilterPill } from '@ab/mobile-kit';
import { listsOf, useChatLists } from '@/inbox/lists/lib/use-chat-lists';
import { catalogCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import { nameOf, reachText } from '@/inbox/leads/crm/contacts/contact-words';
import type { ContactsAccess } from '@/inbox/leads/crm/contacts/contacts.types';
import { useContactPeopleQuery } from '@/inbox/leads/crm/contacts/use-contact-people';
import { pickRead } from '@/inbox/leads/crm/contacts/parts/PickSheet';
import type { PickRead } from '@/inbox/leads/crm/contacts/parts/PickSheet/PickSheet.types';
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
 * "To me" with inbox.claim or inbox.assign; colleagues and nobody with inbox.assign only
 * (docs/77 contacts plan «Keys»).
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

/** The live tags to add or remove, read only while one of those sheets is open. */
function useTagOffer(open: BulkKind | null) {
  const read = useQuery({
    ...crmTagsQuery(catalogCalls),
    enabled: open === 'tag' || open === 'untag',
  });
  const live = (read.data?.items ?? []).filter((tag) => !tag.archived);
  return { tags: live.map((tag) => ({ value: tag.id, label: tag.name })), read: pickRead(read) };
}

/** Colleagues are read only with inbox.assign; «to me» alone needs no read. */
function usePeopleOffer(open: BulkKind | null, access: ContactsAccess) {
  const assigns = access.can('inbox.assign');
  const read = useContactPeopleQuery(open === 'assign' && assigns);
  return {
    choices: assignChoices(access, read.data?.items ?? []),
    read: assigns ? pickRead(read) : undefined,
  };
}

/** Each sheet's choices with the read behind them, read only while that sheet is open. */
export function useBulkChoices({ access, open, selected }: ChoicesInput) {
  const tag = useTagOffer(open);
  const listsRead = useChatLists(open === 'list' && access.can('inbox.lists'));
  const people = usePeopleOffer(open, access);
  return {
    choices: {
      tag: tag.tags,
      untag: tag.tags,
      list: listsOf(listsRead.data).map((list) => ({ value: list.id, label: list.name })),
      assign: people.choices,
      merge: selected.map(mergeChoice),
    } satisfies Record<BulkKind, FilterPill<string>[]>,
    reads: {
      tag: tag.read,
      untag: tag.read,
      list: pickRead(listsRead),
      assign: people.read,
      merge: undefined,
    } satisfies Record<BulkKind, PickRead | undefined>,
  };
}
