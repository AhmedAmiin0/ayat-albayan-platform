import {
  endedLooks,
  endedOffer,
  useInstantPassed,
  useLessonReopened,
  type EndedOffer,
} from '@ab/client-core';
import { useState } from 'react';
import { supabase } from '../../../../lib/http/supabase';
import { t } from '../../../../lib/i18n/i18n';
import { classroomError } from '../../../state/room-failure';
import type { NoticeAction } from '../../RoomNotice';
import type { EndedOfferProps, EndedOfferView } from './EndedOffer.types';

const R = t.roomReopen;
const LOOKS = endedLooks({ ...R, endedBody: t.roomFlow.ended.body });

type Presses = Readonly<Record<EndedOffer, (() => void) | null>>;

const againOf = (offer: EndedOffer, presses: Presses): NoticeAction | undefined => {
  const { label } = LOOKS[offer];
  const onPress = presses[offer];
  return label !== null && onPress !== null ? { label, onPress } : undefined;
};

/** While the reopen runs the buttons give way to a spinner; the line says what it waits for. */
const lineOf = (v: { offer: EndedOffer; busy: boolean; failure: string | null }): string =>
  v.busy ? R.reopening : (v.failure ?? LOOKS[v.offer].detail);

/** The ended screen's offer, from the server's reopen window and the Realtime reopened card. */
export function useEndedOffer(props: EndedOfferProps): EndedOfferView {
  const running = !useInstantPassed(props.reopenUntil);
  const reopened = useLessonReopened(supabase, running ? props.lessonId : null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const offer = endedOffer({ running, reopened, mayReopen: props.reopen !== null });
  const reopenThenJoin = (reopen: () => Promise<unknown>) => () => {
    setBusy(true);
    setFailure(null);
    void reopen()
      .then(props.onAgain, (e: unknown) => setFailure(classroomError(e)))
      .finally(() => setBusy(false));
  };
  const presses = {
    reopen: props.reopen && reopenThenJoin(props.reopen),
    retry: props.onAgain,
    rejoin: props.onAgain,
    none: null,
  };
  return { detail: lineOf({ offer, busy, failure }), busy, again: againOf(offer, presses) };
}
