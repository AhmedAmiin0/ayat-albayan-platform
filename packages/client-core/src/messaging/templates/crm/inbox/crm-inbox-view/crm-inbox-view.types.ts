import type { UserRole } from '@ab/catalog';
import type { CrmInboxPreviewRole, InboxTab } from '@ab/shared';
import type { ChannelChoice, CrmListTab } from './crm-inbox-view.schemas';

export interface CrmListViewer {
  role: UserRole;
  /** The viewer's permission keys. */
  keys: readonly string[];
  /** Preview as (inbox.preview_as): that role's tabs instead of the viewer's. */
  preview: CrmInboxPreviewRole | undefined;
}

export interface CrmListTabs {
  tabs: CrmListTab[];
  teamStrip: boolean;
}

export interface CrmListParts {
  tab: InboxTab;
  channel: ChannelChoice;
  assignee: string | undefined;
  as: CrmInboxPreviewRole | undefined;
}
