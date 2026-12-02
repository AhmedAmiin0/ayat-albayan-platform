import { useInboxMode } from '@/features/messaging/inbox/shared/mode';

/** Only the admin sees where a lead came from. */
export const useLeadSourceTag = (): boolean => useInboxMode() === 'admin';
