import { Redirect } from 'expo-router';
import { InvalidLinkScreen } from '@ab/mobile-kit';
import { MeetingJoinLink } from '@/core/links/MeetingJoinLink';
import { TeacherLinkGate } from '@/core/links/TeacherLinkGate';
import { JoinTarget } from './JoinTarget';
import { useTeacherJoinLink } from './use-teacher-join-link';

/**
 * api.ayatalbayan.com/join/<token>: the teacher's way into the lesson the token names, or any staff
 * member's into the meeting a marked link names. Another link is another screen (key).
 *
 * A link acts once. Another screen of the app above it (an answered call's room, a chat, another
 * link) uses it up: nothing of it stays to ask, join or open, and uncovered it is the reader's
 * landing, never the room they have just left. Only a lesson that still waits for its room goes on
 * waiting when that screen goes (use-link-cover.ts).
 */
export function TeacherJoinLink() {
  const { url, home, goHome, cover, token, meeting } = useTeacherJoinLink();
  if (cover === 'above') return null;
  if (cover === 'gone') return <Redirect href={home} />;
  if (meeting !== null) return <MeetingJoinLink key={url} link={meeting} />;
  if (token === null) return <InvalidLinkScreen url={url} onHome={goHome} />;
  return (
    <TeacherLinkGate url={url}>
      <JoinTarget key={url} token={token} url={url} />
    </TeacherLinkGate>
  );
}
