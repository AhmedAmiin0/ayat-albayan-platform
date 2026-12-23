import type { Permission, UserRole } from '@ab/catalog';
import type { CrmGatedChat } from '@ab/client-core';
import type { CrmInboxPreviewRole } from '@ab/shared';

/** The signed-in person as the gated inbox needs them. */
export interface CrmViewer {
  id: string | null;
  role: UserRole | null;
  keys: readonly Permission[];
  can: (key: Permission) => boolean;
}

/** The gated side of one chat; null id: the switch is off, or no conversation they may see. */
export interface CrmChat extends CrmGatedChat {
  as: CrmInboxPreviewRole | undefined;
  viewer: CrmViewer;
}
