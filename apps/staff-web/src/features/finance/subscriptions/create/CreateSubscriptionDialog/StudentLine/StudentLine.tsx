import { Button, Ltr, t } from '@ab/web-kit';
import { StudentPicker } from '@/features/finance/subscriptions/create/StudentPicker';
import type { StudentLineProps } from './StudentLine.types';

/** The picked student, or the picker until one is picked. */
export function StudentLine({ student, preset, onPick }: StudentLineProps) {
  if (!student) return <StudentPicker onPick={onPick} />;
  return (
    <p className="flex flex-wrap items-baseline gap-2 text-sm">
      <span className="text-ink-3">{t.subscriptions.student}</span>
      <span className="font-semibold text-ink">{student.name}</span>
      <Ltr className="text-xs text-ink-3">{student.code ?? ''}</Ltr>
      {!preset && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onPick(null)}>
          {t.common.edit}
        </Button>
      )}
    </p>
  );
}
