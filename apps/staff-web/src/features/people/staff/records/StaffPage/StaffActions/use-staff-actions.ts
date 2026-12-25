import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { staffCandidates } from '@/features/people/staff/api';

type OpenDialog = 'person' | 'existing' | null;

/** What staff.write adds to the page: one new person, or those the academy already knows. */
export function useStaffActions() {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { can } = usePermissions();
  const canWrite = can('staff.write');
  const candidates = useQuery({ ...staffCandidates, enabled: canWrite });
  return {
    canWrite,
    hasDepartments: can('staff.read') && !can('settings.read'),
    candidates: candidates.data?.items ?? [],
    dialog,
    open: setDialog,
    close: () => setDialog(null),
  };
}
