import type { Permission, UserRole } from '@ab/catalog';
import type { CrmInboxPreviewRole } from '@ab/shared';

/**
 * Who asks, as the page sees them: their own role and keys, or the previewed role's (`preview`,
 * read only). `masked`: a teacher, whatever she previews, or an admin previewing as one, whose
 * answers carry thread refs, never a phone, and never name the colleague who holds a chat.
 */
export interface CrmViewer {
  id: string;
  /** admin, sales or teacher: the API refuses every other role, as TeacherScopes does. */
  role: UserRole;
  preview: CrmInboxPreviewRole | null;
  keys: readonly Permission[];
  masked: boolean;
}
