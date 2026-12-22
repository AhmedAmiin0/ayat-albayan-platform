import { View } from 'react-native';
import { Button, EmptyState, FilterPills, Note, Sheet, space, t } from '@ab/mobile-kit';
import type { PickSheetProps } from './PickSheet.types';
import { usePickSheet } from './use-pick-sheet';

/** A tag, a person, a chat list or the contact that stays: pick one, then apply. */
export function PickSheet(props: PickSheetProps) {
  const sheet = usePickSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      testID={props.testID}
      label={props.title}
      title={props.title}
      scroll
    >
      <View style={{ gap: space[4], padding: space[4] }}>
        {props.note ? <Note>{props.note}</Note> : null}
        {sheet.items.length === 0 ? <EmptyState title={t.crm.contacts.phone.noChoices} /> : null}
        <FilterPills
          items={sheet.items}
          value={sheet.value}
          onChange={sheet.pick}
          accessibilityLabel={props.title}
          role="radiogroup"
          wrap
        />
        <Button
          label={props.confirm}
          onPress={sheet.apply}
          disabled={!sheet.ready}
          busy={props.busy === true}
        />
      </View>
    </Sheet>
  );
}
