import { usePermissions } from '@ab/web-kit';

export const useStudentLinks = (): boolean => usePermissions().can('students.read');
