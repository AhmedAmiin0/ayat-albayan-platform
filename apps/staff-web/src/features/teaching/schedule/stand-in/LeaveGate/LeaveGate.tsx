import { FormAlert, ListSkeleton, t } from '@ab/web-kit';
import type { LeaveGateProps } from './LeaveGate.types';
import { useLeaveGate } from './use-leave-gate';

/** A page of the leave part: with the part off it does not exist. */
export function LeaveGate({ children }: LeaveGateProps) {
  const { open, waiting } = useLeaveGate();
  if (open) return children;
  return waiting ? <ListSkeleton /> : <FormAlert>{t.common.notFound}</FormAlert>;
}
