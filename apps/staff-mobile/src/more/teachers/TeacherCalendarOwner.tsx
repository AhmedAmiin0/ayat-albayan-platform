import { TEACHER_CALENDAR_OWNERS, type TeacherCalendarOwner as Owner } from '@ab/catalog';
import { googleMapCalls } from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsAdmin, t, pathKey, ErrorState, FilterPills, Section, call } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';

const map = googleMapCalls(call);

const fill = (template: string, n: number) => template.replace('{n}', String(n));

/** docs/24: base-role admins only; the API refuses everyone else too. */
export function TeacherCalendarOwner({ teacherId }: { teacherId: string }) {
  const T = t.googleSync.teacherCalendar;
  const admin = useIsAdmin();
  const path = `/admin/google/teachers/${teacherId}/calendar-owner`;
  const query = useQuery({
    queryKey: pathKey(path),
    queryFn: () => map.calendarOwner({ id: teacherId }),
    enabled: admin,
  });
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (owner: Owner) => map.setCalendarOwner({ id: teacherId }, { owner }),
    onSuccess: (view) => client.setQueryData(pathKey(path), view),
  });
  if (!admin) return null;
  const view = query.data;
  const failed = !view && query.isError;
  return (
    <Section title={T.title}>
      {view ? (
        <>
          <FilterPills
            role="radiogroup"
            wrap
            accessibilityLabel={T.title}
            items={TEACHER_CALENDAR_OWNERS.map((value) => ({
              value,
              label: T[value],
              disabled: save.isPending,
            }))}
            value={view.owner}
            onChange={(owner) => {
              if (owner !== view.owner) save.mutate(owner);
            }}
          />
          <Note>{T.warning}</Note>
          <Note>{fill(T.managed, view.managed)}</Note>
          <Note>{fill(T.scriptPresent, view.script_event_present)}</Note>
          {save.isSuccess ? <Note>{T.saved}</Note> : null}
          {save.isError ? <Note>{t.common.error}</Note> : null}
        </>
      ) : null}
      {failed ? <ErrorState message={T.loadError} onRetry={() => void query.refetch()} /> : null}
    </Section>
  );
}
