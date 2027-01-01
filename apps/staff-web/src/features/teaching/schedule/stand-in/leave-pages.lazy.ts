import { lazy } from 'react';

// The pages load when one is opened: nobody else pays for a part that may be off (docs/83-hr.md §1).
export const LeaveLessonsPage = lazy(async () => ({
  default: (await import('./LeaveLessonsPage')).LeaveLessonsPage,
}));
export const LeaveListPage = lazy(async () => ({
  default: (await import('./LeaveListPage')).LeaveListPage,
}));
