import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { t } from '@ab/web-kit';
import {
  createStudent,
  duplicateCandidates,
  mergeStudents,
  STUDENTS_KEY,
} from '@/features/people/students/api';
import {
  toCreateBody,
  type CreateStudentValues,
} from '@/features/people/students/create/create-student';
import type { StudentRef } from '@ab/shared';
import type { CreateStudentDialogProps } from './CreateStudentDialog.types';

export function useCreateStudentDialog({ onDone, leadId }: CreateStudentDialogProps) {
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
  const finish = (notice: string) => {
    void queryClient.invalidateQueries({ queryKey: STUDENTS_KEY });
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
      } else setError(t.common.error);
    }
  };

  const confirmMerge = async (kept: StudentRef, values: CreateStudentValues) => {
    createdId.current ??= (await createStudent(toCreateBody(values, true, leadId))).id;
    await mergeStudents({ keptId: kept.id, mergedId: createdId.current });
    finish(t.students.mergeDone);
  };

  const backToDuplicates = () => {
    setMergeInto(null);
    setBackFromMerge(true);
  };
  return {
    pending,
    candidates,
    mergeInto,
    setMergeInto,
    error,
    backFromMerge,
    submit,
    confirmMerge,
    backToDuplicates,
  };
}
