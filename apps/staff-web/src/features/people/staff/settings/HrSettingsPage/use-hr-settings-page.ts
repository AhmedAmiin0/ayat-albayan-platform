import { useQuery } from '@tanstack/react-query';
import { hrSettings } from '@/features/people/staff/api';

export function useHrSettingsPage() {
  return { view: useQuery(hrSettings) };
}
