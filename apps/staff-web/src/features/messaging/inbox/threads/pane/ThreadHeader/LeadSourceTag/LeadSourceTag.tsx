import type { ThreadView } from '@ab/shared';
import { t } from '@ab/web-kit';
import { useLeadSourceTag } from './use-lead-source-tag';

export function LeadSourceTag({ thread: th }: { thread: ThreadView }) {
  const admin = useLeadSourceTag();
  if (!admin || !th.lead_source) return null;
  return <span>{t.enums.leadSource[th.lead_source]}</span>;
}
