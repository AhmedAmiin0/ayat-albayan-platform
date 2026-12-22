import { t } from '../../../../lib/i18n/i18n';
import { RoomNotice } from '../../RoomNotice';
import { hangUp } from '../room-end.helpers';
import type { EndedOfferProps } from './EndedOffer.types';
import { useEndedOffer } from './use-ended-offer';

/** Ended for everyone: reopen (teacher, admin) or retry (family) while the lesson time runs. */
export function EndedOffer(props: EndedOfferProps) {
  const offer = useEndedOffer(props);
  return (
    <RoomNotice
      testID="room-closed-endedAll"
      message={t.classroom.closedHint}
      detail={offer.detail}
      icon={hangUp}
      busy={offer.busy}
      again={offer.again}
      onBack={props.onBack}
    />
  );
}
