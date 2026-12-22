import { View } from 'react-native';
import { Button, Field, space, t } from '@ab/mobile-kit';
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
      <Field
        label={t.crm.contacts.phone.list.search}
        value={p.text}
        onChangeText={p.onText}
        onSubmitEditing={p.onSearch}
        returnKeyType="search"
        testID="contacts-search"
      />
      <ViewChips value={p.chip} onPick={p.onChip} />
      <View style={{ flexDirection: 'row', gap: space[2] }}>
        <Button label={filter} onPress={p.onFilters} variant="secondary" />
        <Button label={t.crm.contacts.phone.list.saveView} onPress={p.onViews} variant="ghost" />
      </View>
    </View>
  );
}
