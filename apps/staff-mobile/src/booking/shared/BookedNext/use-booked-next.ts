import { router } from 'expo-router';
import { useTabOpen } from '@/core/auth/use-tab-open';
import { viewerToday } from '@/calendar';
import { useViewerTz } from '@/core/lib/clock';

export function useBookedNext() {
  const viewerZone = useViewerTz();
  const toSchedule = useTabOpen('schedule');
  // The schedule's `date` is a viewer day (docs/34): it pages by the viewer's days.
  const openSchedule = (startsAt: string) =>
    router.replace({
      pathname: '/schedule',
      params: { date: viewerToday(new Date(startsAt), viewerZone) },
    });
  return { toSchedule, openSchedule };
}
