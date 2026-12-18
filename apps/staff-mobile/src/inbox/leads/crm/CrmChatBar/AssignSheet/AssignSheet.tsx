import { View } from 'react-native';
import { FilterPills, Sheet, space, t } from '@ab/mobile-kit';
import type { AssignSheetProps } from './AssignSheet.types';
import { useAssignSheet } from './use-assign-sheet';

/** «من يتولى المحادثة»: assign, reassign or hand back; never the lead's owner. */
export function AssignSheet(props: AssignSheetProps) {
  const sheet = useAssignSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      testID="crm-assign"
      label={t.crm.inbox.actions.assignTitle}
      title={t.crm.inbox.actions.assignTitle}
    >
      <View style={{ padding: space[4] }}>
        <FilterPills
          items={sheet.choices}
          value={sheet.value}
          onChange={sheet.pick}
          accessibilityLabel={t.crm.inbox.actions.assignTitle}
          role="radiogroup"
          wrap
        />
      </View>
    </Sheet>
  );
}
