import { Button, Ltr, t } from '@ab/web-kit';
import { StudentPicker } from '@/features/finance/subscriptions/create/StudentPicker';
import type { PickedStudentProps } from './PickedStudent.types';

/** The student the package is for, or the search to pick one. */
export function PickedStudent({ student, fixed, onPick }: PickedStudentProps) {
  if (!student) return <StudentPicker onPick={onPick} />;
  return (
    <p className="flex flex-wrap items-baseline gap-2 text-sm">
      <span className="text-ink-3">{t.subscriptions.student}</span>
      <span className="font-semibold text-ink">{student.name}</span>
      <Ltr className="text-xs text-ink-3">{student.code ?? ''}</Ltr>
      {!fixed && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onPick(null)}>
          {t.common.edit}
        </Button>
      )}
    </p>
  );
}
