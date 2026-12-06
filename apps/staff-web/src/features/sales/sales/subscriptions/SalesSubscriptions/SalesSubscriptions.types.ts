import type { SalesSubscriptionKind } from '@ab/shared';

export interface SalesSubscriptionsProps {
  /** The open list, from the route (`?kind=confirmed`; pending is the default). */
  kind: SalesSubscriptionKind;
  onKind: (kind: SalesSubscriptionKind) => void;
  /** Confirmed only: the subscription whose history is open (`?history=`). */
  history?: string | undefined;
  onHistory?: (id: string | null) => void;
}
