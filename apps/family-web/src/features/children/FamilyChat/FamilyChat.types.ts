import type { PortalStudent } from '@ab/shared';

export interface Props {
  student: PortalStudent;
}

/** What the lesson bar opens; the last refusal of each, or null. */
export interface ChatFailures {
  lesson: Error | null;
  resource: Error | null;
}
