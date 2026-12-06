import { ListSkeleton, Button, FormAlert, Dialog, t } from '@ab/web-kit';
import { EditForm } from './EditForm';
import type { EditUsedBeforeDialogProps } from './EditUsedBeforeDialog.types';
import { useEditUsedBeforeDialog } from './use-edit-used-before-dialog';

const e = t.salesMoney.usedBeforeEdit;

export function EditUsedBeforeDialog(props: EditUsedBeforeDialogProps) {
  const { state, run, blocked } = useEditUsedBeforeDialog(props);
  return (
    <Dialog
      title={e.title}
      onClose={props.onClose}
      actions={
        <Button type="button" variant="ghost" onClick={props.onClose}>
          {e.cancel}
        </Button>
      }
    >
      {state.isPending && <ListSkeleton />}
      {state.isError && <FormAlert>{t.common.error}</FormAlert>}
      {blocked && <FormAlert>{e.errors[blocked]}</FormAlert>}
      {state.data && !blocked && <EditForm state={state.data} run={run} />}
    </Dialog>
  );
}
