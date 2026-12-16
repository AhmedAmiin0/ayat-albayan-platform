import { threadRefSchema } from '@ab/shared';
import { useNavigate } from '@tanstack/react-router';
import type { InboxPageProps } from '@/features/messaging/inbox/threads/list/InboxPage';
import { chatLink } from '@/features/messaging/inbox/shared/mode';
import type { TeacherInboxPageProps } from './TeacherInboxPage.types';

export function useTeacherInboxPage({ search, chatRef }: TeacherInboxPageProps): InboxPageProps {
  const navigate = useNavigate();
  const { phone: _ignored, ...list } = search;
  // A path that is not a ref opens the list, never a request the API would refuse.
  const ref = threadRefSchema.safeParse(chatRef).data;
  return {
    search: ref ? { ...list, phone: ref } : list,
    onSearch: (next, how) => void navigate({ ...chatLink('teacher', next), ...how }),
  };
}
