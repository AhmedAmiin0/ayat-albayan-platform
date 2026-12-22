import { t } from '../../../lib/i18n/i18n';
import { RoomNotice } from '../RoomNotice';
import type { RoomEndProps } from './RoomEnd.types';
import { EndedOffer } from './EndedOffer';
import { alertIcon, closedNotice } from './room-end.helpers';

export function RoomEnd(props: RoomEndProps) {
  const { phase, kind, presence, onAgain, onBack, onBrowser } = props;
  if (phase.step === 'failed') {
    return (
      <RoomNotice
        testID="room-failed"
        message={phase.message}
        icon={alertIcon}
        again={{ label: t.classroom.retry, onPress: onAgain }}
        browser={onBrowser ? { label: t.mobileRoom.openInBrowser, onPress: onBrowser } : undefined}
        onBack={onBack}
      />
    );
  }
  return phase.why === 'endedAll' ? (
    <EndedOffer
      reopenUntil={phase.reopenUntil ?? null}
      lessonId={props.lessonId}
      reopen={phase.mayReopen === true ? props.reopen : null}
      onAgain={onAgain}
      onBack={onBack}
    />
  ) : (
    <RoomNotice {...closedNotice(phase, { kind, presence, onAgain })} onBack={onBack} />
  );
}
