import { View } from 'react-native';
import { Button, space, t } from '@ab/mobile-kit';
import { SearchField } from '@/core/ui/form/SearchField';
import { ViewChips } from '@/inbox/leads/crm/contacts/ContactsScreen/ViewChips';
import type { ContactsToolbarProps } from './ContactsToolbar.types';

/** Under the header, as the board: the search, the view chips, then filters and saved views. */
export function ContactsToolbar(p: ContactsToolbarProps) {
  const filter =
    p.setCount === 0
      ? t.crm.contacts.phone.list.filter
      : `${t.crm.contacts.phone.list.filter} · ${String(p.setCount)}`;
  return (
    <View style={{ gap: space[2] }}>
      <SearchField
        key={p.searchKey}
        label={t.crm.contacts.phone.list.search}
        initial={p.query}
        onSearch={p.onSearch}
        compact
      />
      <ViewChips value={p.chip} filters={p.filters} onPick={p.onChip} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        <Button label={filter} onPress={p.onFilters} variant="secondary" />
        <Button label={t.crm.contacts.phone.list.saveView} onPress={p.onViews} variant="ghost" />
      </View>
    </View>
  );
}
