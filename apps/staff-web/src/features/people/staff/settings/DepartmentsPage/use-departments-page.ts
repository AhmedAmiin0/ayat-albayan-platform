import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { useHrPartOn, useStaffLive } from '@/features/people/staff/api';

export function useDepartmentsPage() {
  const [adding, setAdding] = useState(false);
  const on = useHrPartOn('staff_file');
  const { can } = usePermissions();
  useStaffLive();
  return {
    readable: on && can('staff.read'),
    onAdd: can('staff.write') ? () => setAdding(true) : null,
    adding,
    onAdded: () => setAdding(false),
  };
}
