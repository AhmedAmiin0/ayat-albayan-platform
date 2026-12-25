import { Dialog, FormAlert } from '@ab/web-kit';
import { ChoiceList } from './ChoiceList';
import { DialogActions } from './DialogActions';
import type { ExistingDialogProps } from './ExistingDialog.types';
import { Outcome } from './Outcome';
import { useExistingDialog } from './use-existing-dialog';

/** Files for those the academy already knows, in one press; nobody gets a message. */
export function ExistingDialog(props: ExistingDialogProps) {
  const { words, outcome, said, list, actions, leave, error } = useExistingDialog(props);
  return (
    <Dialog
      title={words.title}
      description={outcome === null ? words.intro : undefined}
      onClose={leave}
      actions={<DialogActions {...actions} isDone={outcome !== null} onClose={leave} />}
    >
      {outcome === null ? <ChoiceList {...list} /> : <Outcome outcome={outcome} said={said} />}
      {error !== null && <FormAlert>{error}</FormAlert>}
    </Dialog>
  );
}
