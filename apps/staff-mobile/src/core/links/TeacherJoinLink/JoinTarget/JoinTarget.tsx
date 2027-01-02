import { InvalidLinkScreen, Screen, SkeletonCard } from '@ab/mobile-kit';
import { RoomNotOpen } from '@/core/links/RoomNotOpen';
import type { JoinTargetProps } from './JoinTarget.types';
import { useJoinTarget } from './use-join-target';

/** Asks where the link leads, then opens it: the room or the meeting tab, the landing beneath. */
export function JoinTarget(props: JoinTargetProps) {
  const { failedUrl, notOpen, goHome } = useJoinTarget(props);
  if (failedUrl !== null) return <InvalidLinkScreen url={failedUrl} onHome={goHome} />;
  if (notOpen !== null) return <RoomNotOpen text={notOpen} onHome={goHome} />;
  return (
    <Screen>
      <SkeletonCard />
    </Screen>
  );
}
