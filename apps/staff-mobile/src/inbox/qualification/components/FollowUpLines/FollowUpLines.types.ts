import type { LeadProfile } from '@/inbox/qualification/lib/queries';

export interface FollowUpLinesProps {
  lead: LeadProfile;
  total: number | undefined;
}
