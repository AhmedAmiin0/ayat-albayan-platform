import type { Permission, UserRole } from '@ab/catalog';
import type { CrmInboxScope } from '@ab/client-core';
import type { CrmInboxPreviewRole } from '@ab/shared';

/** The signed-in person as the gated inbox needs them. */
export interface CrmViewer {
  id: string | null;
  role: UserRole;
  keys: readonly Permission[];
  can: (key: Permission) => boolean;
}

/** What the list and the open chat share: the client-core scope store, and the switch. */
export interface CrmScope extends Pick<
  CrmInboxScope,
  'preview' | 'setPreview' | 'opened' | 'open'
> {
  on: boolean;
}

/** The open chat's gated side: null id = not opened from the gated list. */
export interface CrmChat {
  on: boolean;
  id: string | null;
  as: CrmInboxPreviewRole | undefined;
  serverNow: string | null;
}
