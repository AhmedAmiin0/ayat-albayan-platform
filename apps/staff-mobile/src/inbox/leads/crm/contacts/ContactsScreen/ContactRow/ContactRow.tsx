import { Checkbox } from '@ab/mobile-kit';
import { View } from 'react-native';
import { contactRow } from './contact-row.helpers';
import type { ContactRowProps } from './ContactRow.types';
import { RowBody } from './RowBody';

/** One person of the list; while ticking, the whole row is one tick box. */
export function ContactRow(props: ContactRowProps) {
  const row = contactRow(props);
  if (!props.selecting) {
    return (
      <View testID="contact-row">
        <RowBody {...row.body} onPress={row.open} />
      </View>
    );
  }
  return (
    <Checkbox
      testID="contact-pick"
      checked={props.selected}
      onChange={row.toggle}
      label={row.pickLabel}
    >
      <RowBody {...row.body} />
    </Checkbox>
  );
}
