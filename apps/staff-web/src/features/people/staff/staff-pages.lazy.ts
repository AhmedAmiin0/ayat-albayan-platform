import { lazy } from 'react';

// A page loads when it is opened: nobody else pays for a part that may be off (docs/83-hr.md §1).
export const StaffPage = lazy(async () => ({ default: (await import('./records')).StaffPage }));
export const StaffFilePage = lazy(async () => ({
  default: (await import('./records')).StaffFilePage,
}));
export const DepartmentsPage = lazy(async () => ({
  default: (await import('./settings')).DepartmentsPage,
}));
export const HrSettingsPage = lazy(async () => ({
  default: (await import('./settings')).HrSettingsPage,
}));
