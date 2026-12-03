import { t } from '@ab/web-kit';
import { EditTimeLink } from '@/features/teaching/schedule/edit-time/EditTimeLink';
import { DetailRow } from '@/features/teaching/schedule/lesson/DetailRow';
import type { TimeRowProps } from './TimeRow.types';

export function TimeRow({ lesson, when, studentLines, teacherLine, onEditTime }: TimeRowProps) {
  return (
    <DetailRow label={t.schedule.time}>
      <span className="block">{when}</span>
      {studentLines.map((line) => (
        <span key={line} className="block text-xs text-ink-2">
          {line}
        </span>
      ))}
      {teacherLine && <span className="block text-xs text-ink-2">{teacherLine}</span>}
      <EditTimeLink lesson={lesson} onEdit={onEditTime} />
    </DetailRow>
  );
}
