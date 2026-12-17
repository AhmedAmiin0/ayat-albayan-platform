import type { MetaAppView } from '@ab/shared';

export interface MetaAppCardProps {
  view: MetaAppView;
  /** numbers.manage: without it only the ids and the secret chips show. */
  manage: boolean;
}
