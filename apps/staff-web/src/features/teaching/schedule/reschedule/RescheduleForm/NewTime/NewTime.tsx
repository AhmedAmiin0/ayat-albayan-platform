import { t } from '@ab/web-kit';
import { durationMin } from '@/features/teaching/schedule/lesson/lessons';
import { SlotPicker } from '@/features/teaching/schedule/reschedule/SlotPicker';
import { PickedSlot } from './PickedSlot';
import type { NewTimeProps } from './NewTime.types';

/** The teacher's slot grid, then the picked time and, for a series, its days. */
export function NewTime({ lesson, teacherId, near, onPick, ...picked }: NewTimeProps) {
  return (
    <>
      <div className="grid gap-1.5">
        <p className="text-xs font-semibold text-ink-2">{t.lessons.newTime}</p>
        <SlotPicker
          teacherId={teacherId}
          durationMin={durationMin(lesson)}
          studentIds={lesson.students.map((s) => s.id)}
          studentTz={picked.tz}
          near={near}
          value={picked.startsAt || null}
          onPick={(slot) => onPick(slot.starts_at)}
        />
      </div>
      <PickedSlot {...picked} />
    </>
  );
}
