import type { RenewalPreview, RenewalPreviewRow } from '@ab/shared';
import type { QueryStateProps } from '@ab/web-kit';

export interface RenewalPreviewListProps {
  preview: QueryStateProps<RenewalPreview>['query'];
}

/** The message would have gone, a person decides, or nothing happens. */
export type PreviewKind = 'send' | 'asks' | 'silent';

export interface PreviewGroup {
  kind: PreviewKind;
  rows: readonly RenewalPreviewRow[];
}
