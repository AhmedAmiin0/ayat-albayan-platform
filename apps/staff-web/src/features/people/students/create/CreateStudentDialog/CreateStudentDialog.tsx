import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { t } from '@ab/web-kit';
import { createStudent, duplicateCandidates, mergeStudents, STUDENTS_KEY } from '@/features/people/students/api';
import { toCreateBody, type CreateStudentValues } from '@/features/people/students/create/create-student';
import { CreateStudentForm } from '@/features/people/students/create/CreateStudentForm';
import { createdMergeErrorText, saveErrorText } from '@/features/people/students/save-error';
import { DuplicateDialog } from '@/features/people/students/duplicates/DuplicateDialog';
import { MergeDialog } from '@/features/people/students/duplicates/MergeDialog';
import type { StudentRef } from '@ab/shared';

type CreateStudentDialogProps = {
  onClose: () => void;
  onDone: (notice: string) => void;
  /** Pre-filled values; given → the compact form (see CreateStudentForm). */
  initial?: Partial<CreateStudentValues>;
  /** The inbox lead this registration converts (R-LEAD-06); sent on every create, merge included. */
  leadId?: string;
  title?: string;
};

/**
 * Create a student (R-STU-01..04). On a duplicate (409, R-STU-03) the admin either merges the
 * new entry into the existing student — it is created then folded in, so the typed data stays in
 * the merge history — or creates it anyway as a sibling.
 */
export function CreateStudentDialog({
  onClose,
  onDone,
  initial,
  leadId,
  title,
}: CreateStudentDialogProps) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<CreateStudentValues | null>(null);
  const [candidates, setCandidates] = useState<StudentRef[] | null>(null);
  const [mergeInto, setMergeInto] = useState<StudentRef | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [backFromMerge, setBackFromMerge] = useState(false);
  // Survives a failed merge so a retry never creates the student twice.
  const createdId = useRef<string | null>(null);

  // Not awaited: the open duplicate dialog's profile query is under the same key, and closing
  // must not wait for (or retry) that refetch. The list refreshes in the background.
  const refreshList = () => void queryClient.invalidateQueries({ queryKey: STUDENTS_KEY });
  const finish = (notice: string) => {
    refreshList();
    onDone(notice);
  };

  const submit = async (values: CreateStudentValues, force: boolean) => {
    setError(null);
    try {
      // A failed merge already created the row: "create anyway" must not add a second one.
      if (!createdId.current) await createStudent(toCreateBody(values, force, leadId));
      finish(t.students.created);
    } catch (e) {
      const dupes = duplicateCandidates(e);
      if (dupes) {
        setPending(values);
        setCandidates(dupes);
      } else setError(saveErrorText(e));
    }
  };

  const confirmMerge = async (kept: StudentRef, values: CreateStudentValues) => {
    createdId.current ??= (await createStudent(toCreateBody(values, true, leadId))).id;
    try {
      await mergeStudents({ keptId: kept.id, mergedId: createdId.current });
    } catch (e) {
      // The new file exists whatever became of the merge: the list behind the dialog shows it.
      refreshList();
      throw e;
    }
    finish(t.students.mergeDone);
  };
  const mergeError = (e: unknown, name: string) =>
    createdId.current ? createdMergeErrorText(e, name) : saveErrorText(e);

  if (mergeInto && pending) {
    return (
      <MergeDialog
        kept={mergeInto}
        merged={{ name: pending.name }}
        onConfirm={() => confirmMerge(mergeInto, pending)}
        errorText={(e) => mergeError(e, pending.name)}
        onCancel={() => {
          setMergeInto(null);
          setBackFromMerge(true);
        }}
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
