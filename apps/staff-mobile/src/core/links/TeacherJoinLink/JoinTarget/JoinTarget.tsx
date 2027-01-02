import { InvalidLinkScreen, OpeningLinkScreen, t } from '@ab/mobile-kit';
import { RoomNotOpen } from '@/core/links/RoomNotOpen';
import type { JoinTargetProps } from './JoinTarget.types';
import { useJoinTarget } from './use-join-target';

/** Asks where the link leads, then opens it: the room or the meeting tab, the landing beneath. */
export function JoinTarget(props: JoinTargetProps) {
  const { failure, notOpen, goHome } = useJoinTarget(props);
  if (failure !== null) return <InvalidLinkScreen {...failure} onHome={goHome} />;
  if (notOpen !== null) {
    return <RoomNotOpen text={notOpen} hint={t.appLinks.lessonWait} onHome={goHome} />;
  }
  return <OpeningLinkScreen text={t.appLinks.openingLesson} onHome={goHome} />;
}
