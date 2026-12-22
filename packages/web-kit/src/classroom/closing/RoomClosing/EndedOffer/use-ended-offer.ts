import {
  ApiError,
  endedOffer,
  endedLooks,
  useInstantPassed,
  useLessonReopened,
  type EndedOffer,
} from '@ab/client-core';
import { useState } from 'react';
import { classroomErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import { supabase } from '@ab/web-kit/lib/http/supabase';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { EndedOfferProps, EndedOfferView } from './EndedOffer.types';

const R = t.roomReopen;
const LOOKS = endedLooks({ ...R, endedBody: t.roomFlow.ended.body });

const failureText = (e: unknown): string =>
  e instanceof ApiError ? classroomErrorText(e) : R.failed;

const noop = (): void => undefined;

type Presses = Readonly<Record<EndedOffer, (() => void) | null>>;

const againOf = (offer: EndedOffer, presses: Presses): EndedOfferView['again'] => {
  const { label } = LOOKS[offer];
  const onPress = presses[offer];
  return label !== null && onPress !== null ? { label, onPress } : null;
};

/** The ended screen's offer, from the server's reopen window and the Realtime reopened card. */
export function useEndedOffer({ ended, onRejoin, joining }: EndedOfferProps): EndedOfferView {
  const running = !useInstantPassed(ended.reopenUntil);
  const reopened = useLessonReopened(supabase, running ? ended.lessonId : null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const offer = endedOffer({ running, reopened, mayReopen: ended.reopen !== null });
  const join = onRejoin ?? noop;
  const reopenThenJoin = (reopen: () => Promise<unknown>) => () => {
    setBusy(true);
    setFailure(null);
    void reopen()
      .then(join, (e: unknown) => setFailure(failureText(e)))
      .finally(() => setBusy(false));
  };
  const presses = {
    reopen: ended.reopen && reopenThenJoin(ended.reopen),
    retry: join,
    rejoin: join,
    none: null,
  };
  const view = { detail: LOOKS[offer].detail, again: againOf(offer, presses), failure };
  return { ...view, busy: busy || joining, busyLabel: busy ? R.reopening : t.portal.joining };
}
