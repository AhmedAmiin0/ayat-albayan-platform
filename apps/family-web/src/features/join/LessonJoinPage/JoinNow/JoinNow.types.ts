import type { PortalJoinTarget } from '@ab/shared';

export interface Props {
  target: PortalJoinTarget;
  /** The way in's words; portal.join when absent. */
  label?: string;
}
