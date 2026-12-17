import { t } from '@ab/web-kit';
import { TeacherPicker } from '@/features/teaching/schedule/filters/TeacherPicker';
import { CompactBoard } from '@/features/teaching/schedule/grid/CompactBoard';
import { LessonChip } from '@/features/teaching/schedule/lesson/LessonChip';
import type { CompactDayProps } from './CompactDay.types';
import { useCompactDay } from './use-compact-day';

/**
 * The admin's compact day, laid out like the sales schedule: a teacher filter, status tabs with
 * the day's counts and a row per teacher with lessons, no availability track. A lesson opens the
 * admin drawer with every action.
 */
export function CompactDay(props: CompactDayProps) {
  const s = useCompactDay(props);
  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <TeacherPicker
          teachers={s.teachers}
          value={props.search.teachers ?? []}
          onChange={s.setTeachers}
        />
      </div>
      <CompactBoard
        query={props.query}
        errorText={t.schedule.loadError}
        tabs={s.tabs}
        tab={s.tab}
        onTab={s.setTab}
        empty={s.empty}
        lessons={s.shown}
      >
        {(lesson) => (
          <li className="w-full sm:w-56">
            <LessonChip lesson={lesson} onOpen={props.onOpen} />
          </li>
        )}
      </CompactBoard>
    </>
  );
}
