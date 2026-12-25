import type { StaffEnding } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { staffEnding } from '@/features/people/staff/api';
import { openLines } from './open-items.helpers';
import type { OpenItemsProps } from './OpenItems.types';

export function useOpenItems({ person }: OpenItemsProps) {
  const { can } = usePermissions();
  return {
    ending: useQuery(staffEnding(person.id)),
    linesOf: (ending: StaffEnding) => openLines(ending, { staffId: person.id, can }),
  };
}
