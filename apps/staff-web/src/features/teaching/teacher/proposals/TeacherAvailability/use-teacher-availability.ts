import { useQuery } from '@tanstack/react-query';
import { availabilityQuery, gridTz, timeOffQuery } from '@/features/people/teachers';
import type { TeacherAvailabilityProps } from './TeacherAvailability.types';
import { availabilityTabs } from './availability-tabs';

export function useTeacherAvailability({ me }: Pick<TeacherAvailabilityProps, 'me'>) {
  const rows = useQuery(availabilityQuery(me.id));
  const timeOff = useQuery(timeOffQuery(me.id));
  return {
    rows,
    tz: rows.data ? gridTz(rows.data, me.tz) : me.tz,
    tabs: availabilityTabs(timeOff.data?.length),
  };
}
