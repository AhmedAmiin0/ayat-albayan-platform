import { EmptyState, t } from '@ab/web-kit';
import { SiblingMerge } from '@/features/people/students/duplicates/SiblingMerge';
import type { FamilyPanelProps } from './FamilyPanel.types';

/** docs/30 §1: who holds the chat number, then the one sibling list with merge per row. */
export function FamilyPanel({ student }: FamilyPanelProps) {
  const f = t.students.family;
  const alone = student.siblings.length === 0;
  return (
    <>
      {student.contact_is_self && <p className="mb-4 text-sm text-ink-2">{f.contactIsSelf}</p>}
      {alone && !student.contact_is_self && <EmptyState title={t.students.tabs.noFamily} />}
      <SiblingMerge student={student} siblings={student.siblings} />
    </>
  );
}
