import { FormAlert, RadioChips, t } from '@ab/web-kit';
import { OwnerCounts } from './OwnerCounts';
import type { TeacherCalendarOwnerProps } from './TeacherCalendarOwner.types';
import { useTeacherCalendarOwner } from './use-teacher-calendar-owner';

/** Base-role admins only; the API refuses everyone else too (docs/24). */
export function TeacherCalendarOwner(props: TeacherCalendarOwnerProps) {
  const { admin, noteId, view, loadFailed, options, saved, save, choose } =
    useTeacherCalendarOwner(props);
  if (!admin) return null;
  return (
    <section
      aria-label={t.googleSync.teacherCalendar.title}
      className="mt-6 grid max-w-3xl gap-2 rounded-md border border-rule p-4 text-sm"
    >
      {view && (
        <>
          <RadioChips
            name="calendar_owner"
            legend={t.googleSync.teacherCalendar.title}
            options={options}
            value={view.owner}
            disabled={save.isPending}
            onChange={choose}
            describedBy={noteId}
          />
          <p id={noteId} className="text-xs text-ink-2">
            {t.googleSync.teacherCalendar.warning}
          </p>
          <OwnerCounts view={view} />
          {saved && (
            <p role="status" className="text-xs text-ok">
              {t.googleSync.teacherCalendar.saved}
            </p>
          )}
          {save.isError && <FormAlert>{t.common.error}</FormAlert>}
        </>
      )}
      {!view && loadFailed && <FormAlert>{t.googleSync.teacherCalendar.loadError}</FormAlert>}
    </section>
  );
}
