import type { SavedReplyValues, ThreadView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { profileQuery } from '@/features/people/account';
import type { PrefillContext } from '@/features/messaging/inbox/composer/lib/template-params';

const contactName = (thread: ThreadView, context: PrefillContext) =>
  context.contactName ?? thread.display_name ?? thread.guardian_name ?? thread.lead_name;

/** A missing placeholder value is removed by resolveSavedReply. */
export function useReplyValues(thread: ThreadView, context: PrefillContext): SavedReplyValues {
  const me = useQuery(profileQuery).data;
  return {
    name: contactName(thread, context),
    student: context.firstStudentName ?? context.studentName ?? null,
    assistant: me?.full_name ?? null,
  };
}
