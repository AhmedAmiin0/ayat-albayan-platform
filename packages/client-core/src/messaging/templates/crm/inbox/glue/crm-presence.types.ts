import type { CrmInboxMutations } from '../crm-inbox-api.types';

/** What presence needs from the app: its writes, its cache and whether the chat is in view. */
export interface CrmPresenceDeps {
  id: string;
  writes: Pick<CrmInboxMutations, 'read' | 'viewing'>;
  invalidate: (keys: (readonly unknown[])[]) => Promise<void>;
  /** The chat is in front now (the browser tab shown, the app active). */
  seen: () => boolean;
  /** Calls back when it may have come into view; returns the unsubscribe. */
  onShown: (shown: () => void) => () => void;
}
