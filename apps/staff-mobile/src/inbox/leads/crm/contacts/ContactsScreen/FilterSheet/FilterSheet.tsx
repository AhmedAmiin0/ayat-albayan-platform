import { View } from 'react-native';
import { Button, Sheet, space, t } from '@ab/mobile-kit';
import { FieldValueInput } from '@/inbox/leads/crm/contacts/parts/FieldValueInput';
import { PillGroups } from '@/inbox/leads/crm/contacts/parts/PillGroups';
import type { FilterSheetProps } from './FilterSheet.types';
import { useFilterSheet } from './use-filter-sheet';

/** The board's filters (tag, channel, stage, owner, a custom field and its value) on one sheet. */
export function FilterSheet(props: FilterSheetProps) {
  const s = useFilterSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      testID="contacts-filters"
      label={t.crm.contacts.phone.filters.title}
      title={t.crm.contacts.phone.filters.title}
      size="large"
      scroll
    >
      <View style={{ gap: space[3], padding: space[4] }}>
        <PillGroups groups={s.groups} />
        {s.field ? (
          <FieldValueInput
            field={s.field}
            value={s.draft.value ?? ''}
            onChange={s.onValue}
            serverNow={props.serverNow}
          />
        ) : null}
        <Button label={t.crm.contacts.phone.filters.apply} onPress={s.apply} />
        <Button label={t.crm.contacts.phone.filters.clear} onPress={s.clear} variant="ghost" />
      </View>
    </Sheet>
  );
}
