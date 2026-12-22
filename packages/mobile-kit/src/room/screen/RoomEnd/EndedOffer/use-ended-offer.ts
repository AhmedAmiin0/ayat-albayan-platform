import { endedOffer, endedOfferSchema, useInstantPassed, useLessonReopened } from '@ab/client-core';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '../../../../lib/http/supabase';
import { t } from '../../../../lib/i18n/i18n';
import { classroomError } from '../../../state/room-failure';
import type { EndedOfferProps, EndedOfferView } from './EndedOffer.types';

const R = t.roomReopen;
const lookSchema = z.object({ detail: z.string(), label: z.string().nullable() });
const LOOKS = z
  .record(endedOfferSchema, lookSchema)
  .readonly()
  .decode({
    reopen: { detail: R.teacherBody, label: R.reopen },
    retry: { detail: R.familyBody, label: R.retry },
    rejoin: { detail: R.reopened, label: R.rejoin },
    none: { detail: t.roomFlow.ended.body, label: null },
  });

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
  const { detail, label } = LOOKS[offer];
  const onPress = presses[offer];
  const again = label !== null && onPress ? { label, onPress } : undefined;
  return { detail: failure ?? detail, busy, again };
}
