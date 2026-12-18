import { RoundAction } from '@ab/mobile-kit';
import { MicHold } from '@/inbox/composer/voice/MicHold';
import type { RoundSlotProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';

/** The held microphone while the box is empty, else the send button. */
export function RoundSlot(props: RoundSlotProps) {
  if (props.mic !== null) {
    return (
      <MicHold voice={props.mic}>
        <RoundAction mode="mic" />
      </MicHold>
    );
  }
  return <RoundAction mode="send" disabled={props.disabled} onSend={props.onSend} />;
}
