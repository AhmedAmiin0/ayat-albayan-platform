import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { mergeStudents, STUDENTS_KEY } from '@/features/people/students/api';
import { MergeDialog } from './MergeDialog';
import { SiblingRow } from './SiblingRow';
import { SavedNote } from '@/features/people/students/profile/SavedNote';
import type { StudentRef } from '@ab/shared';

interface SiblingMergeProps {
  student: StudentRef;
  siblings: StudentRef[];
}

/**
 * Merge tool on the profile (R-STU-03): fold another student on the same guardian phone into
 * this one. The merged row's history is kept in student_merges.
 */
export function SiblingMerge({ student, siblings }: SiblingMergeProps) {
  const queryClient = useQueryClient();
  const [merging, setMerging] = useState<StudentRef | null>(null);
  const [done, setDone] = useState(false);
  if (siblings.length === 0 && !done) return null;

  const confirm = async (sibling: StudentRef) => {
    await mergeStudents({ keptId: student.id, mergedId: sibling.id });
    setMerging(null);
    setDone(true);
    await queryClient.invalidateQueries({ queryKey: STUDENTS_KEY });
  };

  return (
    <section className="mt-8 border-t border-rule pt-5">
      <h2 className="mb-3 font-display text-h4 font-bold">{t.students.siblings}</h2>
      {done && <SavedNote>{t.students.mergeDone}</SavedNote>}
      <ul>
        {siblings.map((s) => (
          <SiblingRow key={s.id} sibling={s} onMerge={setMerging} />
        ))}
      </ul>
      {merging && (
        <MergeDialog
          kept={student}
          merged={merging}
          onConfirm={() => confirm(merging)}
          onCancel={() => setMerging(null)}
        />
      )}
    </section>
  );
}
