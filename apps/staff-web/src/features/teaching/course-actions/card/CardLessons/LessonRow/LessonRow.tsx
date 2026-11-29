import { Button, StatusChip } from '@ab/web-kit';
import type { LessonRowProps } from './LessonRow.types';
import { useLessonRow } from './use-lesson-row';

export function LessonRow(props: LessonRowProps) {
  const v = useLessonRow(props);
  return (
    <li>
      <Button
        type="button"
        variant="secondary"
        onClick={v.open}
        className="w-full justify-between font-normal"
      >
        <span>{v.when}</span>
        <StatusChip {...v.chip} size="sm" />
      </Button>
    </li>
  );
}
