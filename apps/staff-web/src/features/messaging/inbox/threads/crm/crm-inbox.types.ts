import type { Permission, UserRole } from '@ab/catalog';
import type { CrmInboxPreviewRole } from '@ab/shared';

/** The signed-in person as the gated inbox needs them. */
export interface CrmViewer {
  id: string | null;
  role: UserRole;
  keys: readonly Permission[];
  can: (key: Permission) => boolean;
}

/** The chat opened from the gated list: its conversation and the page's server time. */
export interface CrmOpened {
  thread: string;
  id: string;
  serverNow: string;
}

/** What the list and the open chat share while the inbox section is on. */
export interface CrmScope {
  on: boolean;
  /** Preview as (inbox.preview_as): every read asks `as`, and nothing writes. */
  preview: CrmInboxPreviewRole | undefined;
  setPreview: (as: CrmInboxPreviewRole | undefined) => void;
  opened: CrmOpened | null;
  open: (chat: CrmOpened) => void;
}

/** The open chat's gated side: null id = not opened from the gated list. */
export interface CrmChat {
  on: boolean;
  id: string | null;
  as: CrmInboxPreviewRole | undefined;
  serverNow: string | null;
}
