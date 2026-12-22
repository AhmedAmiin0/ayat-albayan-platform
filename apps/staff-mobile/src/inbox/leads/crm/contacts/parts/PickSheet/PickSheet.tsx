import { View } from 'react-native';
import {
  Button,
  EmptyState,
  ErrorLine,
  ErrorState,
  FilterPills,
  Note,
  Sheet,
  SkeletonCard,
  space,
  t,
} from '@ab/mobile-kit';
import type { PickSheetProps } from './PickSheet.types';
import { usePickSheet } from './use-pick-sheet';

/**
 * A tag, a person, a chat list or the contact that stays: pick one, then apply. A read on its way
 * or failed says so; «no choices» only after a finished empty read.
 */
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
        {(props.notes ?? []).map((note) => (
          <Note key={note}>{note}</Note>
        ))}
        {sheet.loading ? <SkeletonCard /> : null}
        {sheet.failed ? <ErrorState message={t.common.loadFailed} onRetry={sheet.retry} /> : null}
        {sheet.empty ? <EmptyState title={t.crm.contacts.phone.noChoices} /> : null}
        <FilterPills
          items={sheet.items}
          value={sheet.value}
          onChange={sheet.pick}
          accessibilityLabel={props.title}
          role="radiogroup"
          wrap
        />
        {props.error ? <ErrorLine message={props.error} /> : null}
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
