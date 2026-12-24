import type { StaffDepartment } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import { departments } from '@/features/people/staff/api';
import type { TabPageProps } from '@/features/people/staff/settings/tab-page.types';

/** The departments and the one open form. */
export function useDepartmentsTab({ adding, onAdded }: TabPageProps) {
  const [editing, setEditing] = useState<StaffDepartment | null>(null);
  const { can } = usePermissions();
  const close = () => {
    setEditing(null);
    onAdded();
  };
  return {
    groups: useQuery(departments),
    dialog: adding || editing !== null ? { department: editing, onClose: close } : null,
    /** Without staff.write a row has nothing to press. */
    onEdit: can('staff.write') ? setEditing : null,
  };
}
