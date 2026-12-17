import type { PortalStudent } from '@ab/shared';

export interface Props {
  student: PortalStudent;
}

/** The family chat's opens; the last refusal of each, or null. */
export interface ChatFailures {
  lesson: Error | null;
  meeting: Error | null;
  resource: Error | null;
}
