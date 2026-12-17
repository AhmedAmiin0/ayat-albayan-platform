import { RoundButton } from '../../../../ui';
import { BookIcon } from '../../../live/room-icons';
import type { MushafShareButtonProps } from './MushafShareButton.types';
import { useMushafShareButton } from './use-mushaf-share-button';

/** The leader's «share the mushaf» toggle; nobody else, and never in a Meet lesson. */
export function MushafShareButton(props: MushafShareButtonProps) {
  const share = useMushafShareButton(props);
  if (!props.room.canShare) return null;
  return (
    <RoundButton
      label={share.label}
      tone="plain"
      pressed={share.on}
      onPress={share.toggle}
      icon={(ink) => <BookIcon color={ink} />}
    />
  );
}
