import { isFamilySide } from '@ab/schedule';
import { useState } from 'react';
import { t } from '../../lib/i18n/i18n';
import { shareOffer } from './model/share-offer';
import type { MineAsk } from './model/share.types';
import type { OwnShare, ScreenShareInput } from './screen-share.types';
import { sharesScreenHere } from './share-platform';
import type { useShareAsks } from './use-share-asks';

const P = t.classroom.phoneShare;

interface OwnInput {
  input: ScreenShareInput;
  asks: ReturnType<typeof useShareAsks>;
  enabled: boolean;
}

/** The grant arriving ends one's request, with a line saying so; derived on the change. */
function useGrantNotice(allowed: boolean, mine: MineAsk, granted: () => void) {
  const [was, setWas] = useState(allowed);
  const [notice, setNotice] = useState<string | null>(null);
  if (was !== allowed) {
    setWas(allowed);
    setNotice(allowed && mine === 'pending' ? P.allowed : null);
    if (allowed) granted();
  }
  return { notice, clear: () => setNotice(null) };
}

/** The grant line has done its job once the share runs; it never comes back on a stop. */
function useClearOnStart(on: boolean, clear: () => void) {
  const [was, setWas] = useState(on);
  if (was !== on) {
    setWas(on);
    if (on) clear();
  }
}

/** One's own phone screen: share, stop, or ask the teacher first (docs/78 Part 3). */
export function useOwnShare({ input, asks, enabled }: OwnInput): OwnShare {
  const { client, snap, join } = input;
  const [failed, setFailed] = useState(false);
  const mine = asks.state.mine;
  const grant = useGrantNotice(snap.shareAllowed, mine, () => asks.dispatch({ kind: 'granted' }));
  const on = snap.shareOn;
  useClearOnStart(on, grant.clear);
  const here = sharesScreenHere();
  const allowed = snap.shareAllowed;
  const offer = shareOffer({ enabled, here, role: join.role, on, allowed, mine });
  return {
    offer,
    family: isFamilySide(join.role),
    failed,
    notice: grant.notice ?? (mine === 'denied' ? P.denied : null),
    start: () => {
      setFailed(false);
      void client.setScreenShare(true).then((ok) => setFailed(!ok));
    },
    stop: () => {
      setFailed(false);
      void client.setScreenShare(false);
    },
    request: () => {
      asks.dispatch({ kind: 'asked' });
      asks.send({ t: 'request', what: 'screen' });
    },
    dismiss: () => {
      grant.clear();
      asks.dispatch({ kind: 'dismissed' });
    },
  };
}
