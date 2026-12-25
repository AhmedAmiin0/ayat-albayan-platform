import { ClosingFrame } from '@ab/web-kit/classroom/closing/ClosingFrame';
import { ClosingButtons } from './ClosingButtons';
import { ClosingText } from './ClosingText';
import { EndedOffer } from './EndedOffer';
import type { RoomClosingProps } from './RoomClosing.types';
import { closingView } from './room-closing.helpers';

export function RoomClosing(props: RoomClosingProps) {
  const { icon, again, busy, ended } = closingView(props);
  return (
    <ClosingFrame icon={icon} context={props.context}>
      {ended ? (
        <EndedOffer ended={ended} onRejoin={props.onRejoin} onBack={props.onBack} joining={busy} />
      ) : (
        <>
          <ClosingText {...props} />
          <ClosingButtons
            again={again}
            reload={props.reload}
            onBack={props.onBack}
            busy={busy}
          />
        </>
      )}
    </ClosingFrame>
  );
}
