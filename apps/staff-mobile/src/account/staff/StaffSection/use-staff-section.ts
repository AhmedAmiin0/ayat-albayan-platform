import { staffMeQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { call } from '@ab/mobile-kit';
import { chipWords } from '@/account/staff/paper-words';
import { useStaffFileOn } from '@/account/staff/use-staff-file-on';
import type { StaffSectionProps, StaffSectionView } from './StaffSection.types';

/** null while there is nothing to show: switched off, no staff row (404), or no answer yet. */
export function useStaffSection({ home }: StaffSectionProps): StaffSectionView | null {
  const on = useStaffFileOn();
  const me = useQuery({ ...staffMeQuery(call), enabled: on });
  const data = on && !me.isError ? me.data : undefined;
  if (data === undefined) return null;
  return {
    papers: chipWords(data.papers),
    openPapers: () => router.push(`${home}/account/papers`),
  };
}
