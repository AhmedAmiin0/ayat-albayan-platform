import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { MushafShareButtonProps } from './MushafShareButton.types';
import { useMushafShareButton } from './use-mushaf-share-button';

/** The leader's «share the mushaf» toggle; nobody else, and never in a Meet lesson. */
export function MushafShareButton(props: MushafShareButtonProps) {
  const share = useMushafShareButton(props);
  if (!props.room.canShare) return null;
  return (
    <RoomButton
      icon="book"
      on={share.on}
      label={share.label}
      data-testid="mushaf-share"
      onClick={share.toggle}
    />
  );
}
