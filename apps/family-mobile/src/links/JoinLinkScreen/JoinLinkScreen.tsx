import { LessonLinkScreen } from '@/links/LessonLinkScreen';
import { LinkGate } from '@/links/LinkGate';
import { MeetingLinkScreen } from '@/links/MeetingLinkScreen';
import { useJoinLinkScreen } from './use-join-link-screen';

/** family.ayatalbayan.com/join/<id>: a meeting's token (docs/81 §6), else a lesson's id. */
export function JoinLinkScreen() {
  const { link } = useJoinLinkScreen();
  if (link) return <MeetingLinkScreen link={link} />;
  return (
    <LinkGate>
      <LessonLinkScreen />
    </LinkGate>
  );
}
