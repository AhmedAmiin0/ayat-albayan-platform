import { t } from '@ab/web-kit';
import { useFirstReason } from '@/features/teaching/schedule/stand-in/use-first-reason';
import type { LeaveTableProps } from './LeaveTable.types';

const { title, columns: C } = t.hr.standIn.web;

export const useLeaveTable = ({ round }: Pick<LeaveTableProps, 'round'>) => ({
  table: useFirstReason(round),
  title,
  heads: [C.time, C.student, C.proposed, C.decision],
});
