import type { StaffDepartment } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { t, usePermissions } from '@ab/web-kit';
import { departments } from '@/features/people/staff/api';
import { useLostFocus } from '@/features/people/staff/focus';
import type { AddingProps } from '@/features/people/staff/settings/tab-page.types';

/** The departments and the one open form. */
export function useDepartmentsTab({ adding, onAdded }: AddingProps) {
  const [editing, setEditing] = useState<StaffDepartment | null>(null);
  const { can } = usePermissions();
  const isOpen = adding || editing !== null;
  /** «Choose a leader» is gone once there is one. */
  const section = useRef<HTMLElement>(null);
  useLostFocus(section, isOpen);
  const close = () => {
    setEditing(null);
    onAdded();
  };
  return {
    section,
    words: t.hr.departments,
    groups: useQuery(departments),
    dialog: isOpen ? { department: editing, onClose: close } : null,
    /** Without staff.write a row has nothing to press. */
    onEdit: can('staff.write') ? setEditing : null,
  };
}
