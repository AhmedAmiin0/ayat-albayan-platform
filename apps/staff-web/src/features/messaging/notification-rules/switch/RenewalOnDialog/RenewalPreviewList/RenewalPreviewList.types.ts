import type { RenewalPreview } from '@ab/shared';
import type { QueryStateProps } from '@ab/web-kit';

export interface RenewalPreviewListProps {
  preview: QueryStateProps<RenewalPreview>['query'];
}
