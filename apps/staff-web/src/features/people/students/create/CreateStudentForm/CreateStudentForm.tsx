import { Dialog, RequiredLegend, FormAlert, t } from '@ab/web-kit';
import { CreateStudentActions } from './CreateStudentActions';
import type { CreateStudentFormProps } from './CreateStudentForm.types';
import { StudentFactFields } from './StudentFactFields';
import { StudentPlacementFields } from './StudentPlacementFields';
import { StudentTextField } from './StudentTextField';
import { useCreateStudentForm } from './use-create-student-form';

/** `noValidate` so errors are the Arabic field errors, never the browser's bubble (docs/07 §10). */
export function CreateStudentForm(props: CreateStudentFormProps) {
  const state = useCreateStudentForm(props);
  return (
    <Dialog
      title={props.title ?? t.students.add}
      onClose={props.onCancel}
      actions={<CreateStudentActions state={state} onCancel={props.onCancel} />}
      className="max-w-[640px]"
      wide
    >
      <form
        id={state.formId}
        noValidate
        className="grid gap-x-5 gap-y-4 sm:grid-cols-2"
        onSubmit={state.submit}
      >
        <div className="sm:col-span-2">
          <RequiredLegend />
        </div>
        <StudentTextField state={state} name="name" />
        <StudentTextField state={state} name="guardianPhone" />
        <StudentFactFields state={state} />
        <StudentTextField state={state} name="guardianName" />
        <StudentPlacementFields state={state} />
        {props.error && <FormAlert className="sm:col-span-2">{props.error}</FormAlert>}
      </form>
    </Dialog>
  );
}
