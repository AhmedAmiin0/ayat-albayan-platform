import type { ThreadCache } from '@/inbox/thread/hooks/thread-cache';

export interface SaveNumberProps {
  phone: string;
  /** What the server answered (`httpData`): a row the phone stored may be older than a save. */
  data: ThreadCache | undefined;
}
