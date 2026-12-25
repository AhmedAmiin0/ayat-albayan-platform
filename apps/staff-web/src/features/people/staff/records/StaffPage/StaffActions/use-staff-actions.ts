import { useState, type RefObject } from 'react';
import { usePermissions } from '@ab/web-kit';
import { useLostFocus } from '@/features/people/staff/focus';
import { useStaffCandidates } from '@/features/people/staff/records/use-staff-candidates';

type OpenDialog = 'person' | 'existing' | null;

/** What staff.write adds to the page: one new person, or those the academy already knows. */
export function useStaffActions(title: RefObject<HTMLElement | null>) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { can } = usePermissions();
  const canWrite = can('staff.write');
  const { people } = useStaffCandidates(canWrite);
  useLostFocus(title, dialog !== null);
  return {
    canWrite,
    hasDepartments: can('staff.read') && !can('settings.read'),
    candidates: people,
    dialog,
    open: setDialog,
    close: () => setDialog(null),
  };
}
