import type { Permission, UserRole } from '@ab/catalog';
import type { CrmInboxPreviewRole } from '@ab/shared';

/** The signed-in person as the gated inbox needs them. */
export interface CrmViewer {
  id: string | null;
  role: UserRole | null;
  keys: readonly Permission[];
  can: (key: Permission) => boolean;
}

/** The gated side of one chat: null id = not opened from the gated list (or the switch is off). */
export interface CrmChat {
  id: string | null;
  as: CrmInboxPreviewRole | undefined;
  serverNow: string | null;
  viewer: CrmViewer;
}
