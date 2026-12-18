import { useCrmLogNotes } from '@/inbox/leads/crm';
import { useThreadCalls } from '@/inbox/thread/calls/entries/use-thread-calls';

/** What the chat's log merges in by time besides its messages: calls and internal notes. */
export function useLogExtras(phone: string) {
  return { calls: useThreadCalls(phone), notes: useCrmLogNotes(phone) };
}
