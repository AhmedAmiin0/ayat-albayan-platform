import { Button, ConfirmSwitchDialog, Dialog, FormAlert, t } from '@ab/web-kit';
import { errorText } from '@/features/people/assistants/status';
import { BulkFields } from './BulkFields';
import type { BulkDialogProps } from './BulkDialog.types';
import { useBulkDialog } from './use-bulk-dialog';

/** Removing the salesperson from many students at once asks first, cancel focused. */
export function BulkDialog(props: BulkDialogProps) {
  const d = useBulkDialog(props);
  return (
    <Dialog
      title={d.title}
      onClose={props.onClose}
      compact
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={d.formId} disabled={d.kind === 'none' || d.save.isPending}>
            {t.assistants.brought.bulkApply}
          </Button>
        </>
      }
    >
      <form id={d.formId} className="grid gap-4" onSubmit={d.onSubmit}>
        <BulkFields
          assistants={d.assistants}
          choice={d.choice}
          onChoice={d.setChoice}
          kind={d.kind}
          day={d.day}
          onDay={d.setDay}
        />
        {d.save.isError && !d.confirming && <FormAlert>{errorText(d.save.error)}</FormAlert>}
      </form>
      {d.confirming && (
        <ConfirmSwitchDialog
          title={t.assistants.brought.removeTitle}
          description={d.removeBody}
          yes={t.assistants.brought.removeYes}
          onYes={d.apply}
          onClose={d.stopConfirming}
          pending={d.save.isPending}
          failed={d.save.isError}
        />
      )}
    </Dialog>
  );
}
