import { CreateStudentForm } from '@/features/people/students/create/CreateStudentForm';
import { DuplicateDialog } from '@/features/people/students/duplicates/DuplicateDialog';
import { MergeDialog } from '@/features/people/students/duplicates/MergeDialog';
import type { CreateStudentDialogProps } from './CreateStudentDialog.types';
import { useCreateStudentDialog } from './use-create-student-dialog';

/**
 * Create a student (R-STU-01..04). On a duplicate (409, R-STU-03) the admin either merges the
 * new entry into the existing student — it is created then folded in, so the typed data stays in
 * the merge history — or creates it anyway as a sibling.
 */
export function CreateStudentDialog(props: CreateStudentDialogProps) {
  const { onClose, initial, title } = props;
  const {
    pending,
    candidates,
    mergeInto,
    setMergeInto,
    error,
    backFromMerge,
    submit,
    confirmMerge,
    backToDuplicates,
  } = useCreateStudentDialog(props);

  if (mergeInto && pending) {
    return (
      <MergeDialog
        kept={mergeInto}
        merged={{ name: pending.name }}
        onConfirm={() => confirmMerge(mergeInto, pending)}
        onCancel={backToDuplicates}
      />
    );
  }

  if (candidates && candidates.length > 0 && pending) {
    return (
      <DuplicateDialog
        typed={pending}
        candidates={candidates}
        error={error}
        onClose={onClose}
        focusMerge={backFromMerge}
        onMerge={setMergeInto}
        onCreateAnyway={() => void submit(pending, true)}
      />
    );
  }

  return (
    <CreateStudentForm
      onSubmit={(v) => submit(v, false)}
      onCancel={onClose}
      error={error}
      initial={initial}
      title={title}
    />
  );
}
