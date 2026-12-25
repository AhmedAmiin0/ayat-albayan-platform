import { useFirstReason } from '@/features/teaching/schedule/stand-in/use-first-reason';
import type { LeaveTableProps } from './LeaveTable.types';

export const useLeaveTable = ({ round }: Pick<LeaveTableProps, 'round'>) => ({
  table: useFirstReason(round),
});
