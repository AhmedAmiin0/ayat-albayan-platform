import type { PipelinePerson } from '@ab/shared';

export interface CardOwnerProps {
  /** The chat's owner; null = no owner, drawn as a question mark. */
  owner: PipelinePerson | null;
}
