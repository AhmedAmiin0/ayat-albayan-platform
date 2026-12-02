import { StatusChip } from '@ab/web-kit';
import type { MissedStatusProps } from './MissedStatus.types';
import { useMissedStatus } from './use-missed-status';

/** The missed lesson's status chip, in the academy's words. */
export function MissedStatus({ status }: MissedStatusProps) {
  const chip = useMissedStatus(status);
  return <StatusChip {...chip} size="sm" />;
}
