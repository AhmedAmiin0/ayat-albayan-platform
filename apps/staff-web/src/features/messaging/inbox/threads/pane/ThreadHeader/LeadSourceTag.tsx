import type { ThreadView } from '@ab/shared';
import { t } from '@ab/web-kit';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';

/** Only the admin sees where a lead came from. */
export function LeadSourceTag({ thread: th }: { thread: ThreadView }) {
  const admin = useInboxMode() === 'admin';
  if (!admin || !th.lead_source) return null;
  return <span>{t.enums.leadSource[th.lead_source]}</span>;
}
