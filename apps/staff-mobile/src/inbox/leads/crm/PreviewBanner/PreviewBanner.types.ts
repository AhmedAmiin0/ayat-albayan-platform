import type { CrmInboxPreviewRole } from '@ab/shared';

export interface PreviewBannerProps {
  /** The role previewed; none = the viewer's own view, no banner. */
  as: CrmInboxPreviewRole | undefined;
}
