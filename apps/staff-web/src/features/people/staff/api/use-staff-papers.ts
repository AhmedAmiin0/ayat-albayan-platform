import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { staffPapers } from './hr-api';

/** Somebody's papers, asked for only with staff.papers: the server answers nobody else. */
export function useStaffPapers(id: string) {
  const { can } = usePermissions();
  const allowed = can('staff.papers');
  return { allowed, papers: useQuery({ ...staffPapers(id), enabled: allowed }) };
}
