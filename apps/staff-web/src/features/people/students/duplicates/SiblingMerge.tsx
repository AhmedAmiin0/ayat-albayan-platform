import { studentStatusStyle } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Button, Ltr, StatusChip, t } from '@ab/web-kit';
import { mergeStudents } from '@/features/people/students/api';
import { MergeDialog } from './MergeDialog';
import { SavedNote } from '@/features/people/students/profile/SavedNote';
import type { StudentRef } from '@ab/shared';

type SiblingMergeProps = { student: StudentRef; siblings: StudentRef[] };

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
    // The merged student's lessons, packages, payments and reports move to this one: every open
    // read of the file (course card, money, lessons, reports), not only the student's, is stale.
    await queryClient.invalidateQueries();
  };

  return (
    <section className="mt-8 border-t border-rule pt-5">
      <h2 className="mb-3 font-display text-h4 font-bold">{t.students.siblings}</h2>
      {done && <SavedNote>{t.students.mergeDone}</SavedNote>}
      <ul>
        {siblings.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule py-2.5">
            <Button asChild size="sm" variant="ghost" className="font-semibold">
              <Link
                to="/admin/students/$studentId"
                params={{ studentId: s.id }}
                aria-label={t.students.family.openStudent.replace('{name}', s.name)}
              >
                {s.name}
              </Link>
            </Button>
            <Ltr className="text-xs text-ink-2">{s.code}</Ltr>
            <StatusChip {...studentStatusStyle[s.status]} label={t.enums.studentStatus[s.status]} size="sm" />
            <Button size="sm" variant="secondary" className="ms-auto" onClick={() => setMerging(s)}>
              {t.students.mergeIntoThis}
            </Button>
          </li>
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
