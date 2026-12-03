import { FormAlert, ListSkeleton, TabPanel, Tabs, t } from '@ab/web-kit';
import { AvailabilityGrid } from '@/features/people/teachers/availability/AvailabilityGrid';
import { TimeOffList } from '@/features/people/teachers/time-off/TimeOffList';
import { AVAILABILITY_TABS_ID } from './availability-tabs';
import type { TeacherAvailabilityProps } from './TeacherAvailability.types';
import { useTeacherAvailability } from './use-teacher-availability';

/**
 * The teacher's own weekly availability and time-off (R-TCH-02, R-SCH-08): the same editor the
 * admin uses; the API lets a teacher write only their own row (OwnTeacherGuard). The booking
 * wizard offers only slots inside it (journey 5). One list per tab (docs/66 §1).
 */
export function TeacherAvailability({ me, tab, onTab }: TeacherAvailabilityProps) {
  const v = useTeacherAvailability({ me });
  return (
    <>
      <Tabs
        label={t.availability.tabsLabel}
        tabs={v.tabs}
        value={tab}
        onChange={onTab}
        idPrefix={AVAILABILITY_TABS_ID}
      />
      <TabPanel idPrefix={AVAILABILITY_TABS_ID} value={tab}>
        {tab === 'timeOff' && <TimeOffList teacherId={me.id} />}
        {tab === 'weekly' && v.rows.isError && <FormAlert>{t.common.error}</FormAlert>}
        {tab === 'weekly' && v.rows.isPending && <ListSkeleton />}
        {tab === 'weekly' && v.rows.data && (
          <AvailabilityGrid key={me.id} teacherId={me.id} tz={v.tz} rows={v.rows.data} />
        )}
      </TabPanel>
    </>
  );
}
