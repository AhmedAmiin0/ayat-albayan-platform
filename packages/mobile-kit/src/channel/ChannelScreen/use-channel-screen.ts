import { headerPeople, threadMessages, type ChannelAudience } from '@ab/client-core';
import type { ChannelPage, ChannelParticipantView } from '@ab/shared';
import { t } from '../../lib/i18n/i18n';
import { useChannel } from '../channel-api';
import type { ChannelScreenProps } from './ChannelScreen.types';

/** The family sees who they talk to (the first teacher); staff see the student. */
const AVATAR: Readonly<Record<ChannelAudience, 'people' | 'student'>> = {
  portal: 'people',
  teacher: 'student',
  admin: 'student',
  sales: 'student',
};
/** The newest page's members (an older API's and a loading page's: none). */
const participantsOf = (pages: readonly ChannelPage[] | undefined): ChannelParticipantView[] =>
  pages?.[0]?.participants ?? [];
export function useChannelScreen({ refs }: Pick<ChannelScreenProps, 'refs'>) {
  // The same query the thread reads (one request): it names the student and the people.
  const pages = useChannel(refs).data?.pages;
  const student = pages?.[0]?.student_name ?? '';
  const { others, line, teacher } = headerPeople({
    participants: participantsOf(pages),
    messages: threadMessages(pages),
    you: t.studentChannel.you,
  });
  const avatar = AVATAR[refs.audience] === 'people' ? (teacher ?? others[0] ?? student) : student;
  return { student, line, avatar };
}
