import { InvalidLinkScreen } from '@ab/mobile-kit';
import { MeetingJoinLink } from '@/core/links/MeetingJoinLink';
import { TeacherLinkGate } from '@/core/links/TeacherLinkGate';
import { JoinTarget } from './JoinTarget';
import { useTeacherJoinLink } from './use-teacher-join-link';

/**
 * api.ayatalbayan.com/join/<token>: the teacher's way into the lesson the token names, or any staff
 * member's into the meeting a marked link names. Another link is another screen (key).
 */
export function TeacherJoinLink() {
  const { url, goHome, token, meeting } = useTeacherJoinLink();
  if (meeting !== null) return <MeetingJoinLink key={url} link={meeting} />;
  if (token === null) return <InvalidLinkScreen url={url} onHome={goHome} />;
  return (
    <TeacherLinkGate url={url}>
      <JoinTarget key={url} token={token} url={url} />
    </TeacherLinkGate>
  );
}
