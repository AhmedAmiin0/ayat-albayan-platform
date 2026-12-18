import { Dialog, FormAlert, QueryState, RadioChips, t } from '@ab/web-kit';
import { SaveActions } from '@/features/teaching/classroom/books-library/BookLibraryPage/SaveActions';
import type { AssignDialogProps } from './AssignDialog.types';
import { TeacherChecks } from './TeacherChecks';
import { useAssignDialog } from './use-assign-dialog';

/** Who may open the book in their lessons. */
export function AssignDialog(props: AssignDialogProps) {
  const v = useAssignDialog(props);
  return (
    <Dialog
      title={v.title}
      onClose={props.onClose}
      actions={<SaveActions onCancel={props.onClose} onSave={v.submit} busy={v.busy} />}
    >
      <div className="grid gap-4">
        <RadioChips
          name="book-audience"
          legend={v.title}
          options={v.options}
          value={v.audience}
          onChange={v.setAudience}
        />
        {v.choosing && (
          <fieldset className="grid gap-1">
            <legend className="mb-1 text-sm font-semibold text-ink">
              {t.bookLibrary.assignDialog.teachers}
            </legend>
            <QueryState query={v.teacherList} quiet>
              {() => <TeacherChecks teachers={v.teachers} onToggle={v.toggle} />}
            </QueryState>
          </fieldset>
        )}
        {v.error && <FormAlert>{v.error}</FormAlert>}
        {v.saveFailed && <FormAlert>{t.bookLibrary.saveFailed}</FormAlert>}
      </div>
    </Dialog>
  );
}
