import { useQuery } from '@tanstack/react-query';
import { hrSettings, useStaffLive } from '@/features/people/staff/api';

export function useHrSettingsPage() {
  useStaffLive();
  return { view: useQuery(hrSettings) };
}
