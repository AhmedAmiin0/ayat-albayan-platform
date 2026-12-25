import { Dialog, FormAlert } from '@ab/web-kit';
import { ChoiceList } from './ChoiceList';
import { DialogActions } from './DialogActions';
import type { ExistingDialogProps } from './ExistingDialog.types';
import { Outcome } from './Outcome';
import { useExistingDialog } from './use-existing-dialog';

/** Files for those the academy already knows, in one press; nobody gets a message. */
export function ExistingDialog(props: ExistingDialogProps) {
  const { words, outcome, list, actions, error } = useExistingDialog(props);
  return (
    <Dialog
      title={words.title}
      description={outcome === null ? words.intro : undefined}
      onClose={props.onClose}
      actions={<DialogActions {...actions} isDone={outcome !== null} onClose={props.onClose} />}
    >
      {outcome === null ? <ChoiceList {...list} /> : <Outcome outcome={outcome} />}
      {error !== null && <FormAlert>{error}</FormAlert>}
    </Dialog>
  );
}
