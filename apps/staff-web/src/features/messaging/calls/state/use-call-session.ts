import {
  CallStore,
  callsKeys,
  deriveCall,
  type CallDerived,
  type CallSession,
} from '@ab/client-core';
import type { CallConfigView } from '@ab/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { activeCallsQuery } from '@/features/messaging/calls/api/calls-api';
import type { RtcDeps } from '@/features/messaging/calls/rtc/media';
import { peerMaker, webCalls } from './call-platform';
import { callSwitch, pollOf } from './call-session-input';

export interface CallSessionApi extends Pick<CallDerived, 'row' | 'phase' | 'incoming'> {
  store: CallStore;
  session: CallSession | null;
  notice: string | null;
}

/** The device's call and the incoming rings (docs/28 §3), polled while the user has calls on. */
export function useCallSession(input: {
  config: CallConfigView | undefined;
  rtc: RtcDeps | null;
  play: (s: MediaStream) => void;
}): CallSessionApi {
  const client = useQueryClient();
  const { play, rtc } = input;
  const [store] = useState(
    () => new CallStore(webCalls, () => void client.invalidateQueries({ queryKey: callsKeys.all })),
  );
  const state = useSyncExternalStore(store.subscribe, store.get);
  const { enabled, iceServers } = callSwitch(input.config);
  const active = useQuery(activeCallsQuery({ enabled, live: state.session !== null }));
  const d = deriveCall(state, { ...pollOf(active.data), enabled });

  const makePeer = peerMaker(rtc, play);
  useEffect(() => store.configure(makePeer, iceServers), [store, makePeer, iceServers]);
  useEffect(() => () => store.dispose(), [store]);

  // WhatsApp's answer, the call gone from the server, the 45 s timer, calls switched off.
  const { answer, gone, deadline, off } = d;
  useEffect(
    () => store.follow({ answer, gone, deadline, off }),
    [store, answer, gone, deadline, off],
  );

  return {
    store,
    session: state.session,
    row: d.row,
    phase: d.phase,
    incoming: d.incoming,
    notice: state.notice,
  };
}
