import { createFileRoute } from '@tanstack/react-router';
import { DepartmentsPage } from '@/features/people/staff';

/** /admin/staff/departments: the departments without the settings (staff.read, staff.write). */
export const Route = createFileRoute('/admin/(people)/staff/departments')({
  component: DepartmentsPage,
});
