import type { UserRole } from '@ab/catalog';
import type { InboxTab } from './inbox-tabs.schemas';

export interface InboxTabsInput {
  role: UserRole;
  /** The viewer's permission keys. */
  keys: readonly string[];
}

/** The tabs in screen order, and whether the team strip shows above them. */
export interface InboxTabsView {
  tabs: InboxTab[];
  teamStrip: boolean;
}
