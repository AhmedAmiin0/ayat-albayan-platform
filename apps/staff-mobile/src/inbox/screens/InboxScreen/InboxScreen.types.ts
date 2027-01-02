import type { PipelineParams } from '@/inbox/leads/pipeline';
import type { InboxView } from './inbox-params.schemas';

/** The screen's own navigation: only its search params are written. */
export interface InboxNavigation {
  setParams: (params: PipelineParams & { view?: InboxView | undefined }) => void;
}
