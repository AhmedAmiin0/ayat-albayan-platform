import { InvalidLinkScreen } from '@ab/mobile-kit';
import { TeacherLinkGate } from '@/core/links/TeacherLinkGate';
import { JoinTarget } from './JoinTarget';
import { useTeacherJoinLink } from './use-teacher-join-link';

/** api.ayatalbayan.com/join/<token>: the teacher's way into the lesson the token names. */
export function TeacherJoinLink() {
  const { url, goHome, token } = useTeacherJoinLink();
  if (token === null) return <InvalidLinkScreen url={url} onHome={goHome} />;
  return (
    <TeacherLinkGate url={url}>
      <JoinTarget token={token} url={url} />
    </TeacherLinkGate>
  );
}
