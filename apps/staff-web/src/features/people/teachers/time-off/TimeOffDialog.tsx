import { Button, Dialog, t, FormAlert } from '@ab/web-kit';
import { TimeOffFields } from './TimeOffFields';
import { useTimeOffDialog } from './use-time-off-dialog';

interface Props {
  teacherId: string;
  onClose: () => void;
}

/** Add one-off unavailability (R-TCH-02). Instants are sent as UTC (rule 6). */
export function TimeOffDialog({ teacherId, onClose }: Props) {
  const { formId, draft, set, error, add, submit } = useTimeOffDialog(teacherId, onClose);

  return (
    <Dialog
      title={t.availability.timeOffAdd}
      onClose={onClose}
      hint={t.availability.timeOffTzHint}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={add.isPending}>
            {add.isPending ? t.common.saving : t.availability.timeOffAdd}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <TimeOffFields draft={draft} set={set} />
        {error && <FormAlert className="sm:col-span-2">{error}</FormAlert>}
      </form>
    </Dialog>
  );
}
