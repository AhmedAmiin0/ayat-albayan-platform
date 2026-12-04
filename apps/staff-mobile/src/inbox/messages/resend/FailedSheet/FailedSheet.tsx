import { t, Button, Sheet } from '@ab/mobile-kit';
import { FailedActions } from './FailedActions';
import type { FailedSheetProps } from './FailedSheet.types';
import { useFailedSheet } from './use-failed-sheet';

export function FailedSheet({ message: m, ...props }: FailedSheetProps) {
  const actions = useFailedSheet(props);
  return (
    <Sheet
      open={m !== null}
      label={t.messages.failedMenu}
      testID="failed-sheet"
      onClose={props.onClose}
    >
      {m ? <FailedActions message={m} {...actions} /> : null}
      <Button variant="secondary" label={t.common.cancel} onPress={props.onClose} />
    </Sheet>
  );
}
