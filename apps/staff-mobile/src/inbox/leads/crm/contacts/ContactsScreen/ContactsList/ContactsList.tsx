import { EmptyState, LazyList, t } from '@ab/mobile-kit';
import { ContactRow } from '@/inbox/leads/crm/contacts/ContactsScreen/ContactRow';
import { contactKey } from './contacts-list.helpers';
import type { ContactsListProps } from './ContactsList.types';

/** The one virtualised list over the keyset pages; the next page loads at the end. */
export function ContactsList(p: ContactsListProps) {
  return (
    <LazyList
      testID="contacts-list"
      paged={p.paged}
      keyExtractor={contactKey}
      extraData={p.picked}
      renderItem={({ item }) => (
        <ContactRow
          row={item}
          tags={p.tags}
          serverNow={p.serverNow}
          selecting={p.selecting}
          selected={p.isPicked(item)}
          onOpen={p.onOpen}
          onToggle={p.onToggle}
        />
      )}
      ListEmptyComponent={<EmptyState title={t.crm.contacts.phone.list.empty} />}
    />
  );
}
