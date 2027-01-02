import { useFollowOpen } from '@/features/reporting/reports/group/use-follow-open';
import type { FollowOpenProps } from './FollowOpen.types';

/** The address of a lesson with several students follows the open one. */
export function FollowOpen(props: FollowOpenProps) {
  useFollowOpen(props);
  return null;
}
