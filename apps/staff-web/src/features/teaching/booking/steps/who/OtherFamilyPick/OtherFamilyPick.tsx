import { Button, Ltr, t } from '@ab/web-kit';
import type { OtherFamilyPickProps } from './OtherFamilyPick.types';

/** A student of another family in this group lesson, shown with their guardian (R-SCH-06). */
export function OtherFamilyPick({ pick, onRemove }: OtherFamilyPickProps) {
  const { student, guest } = pick;
  return (
    <div
      role="group"
      aria-label={student.name}
      className="flex min-h-11 flex-wrap items-center gap-2.5"
    >
      <span className="font-semibold">{student.name}</span>
      {student.code && <Ltr className="text-xs text-ink-3">{student.code}</Ltr>}
      <span className="text-xs text-ink-3">{`${t.booking.otherFamily} · ${guest.guardianName}`}</span>
      <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
        {t.booking.removeFromLesson}
      </Button>
    </div>
  );
}
