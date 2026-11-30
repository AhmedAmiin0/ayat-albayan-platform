import {
  CallStore,
  callsKeys,
  deriveCall,
  type CallDerived,
  type CallSession,
  type NoticeAction,
} from '@ab/client-core';
import type { CallConfigView } from '@ab/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { t } from '@ab/mobile-kit';
import { activeCallsQuery } from '@/inbox/thread/calls/api/calls-api';
import type { RtcDeps } from '@/inbox/thread/calls/rtc/media';
import { mobileCalls, peerMaker } from './call-platform';
import { activeOf, callsOn, iceOf } from './call-gates';

export interface CallSessionApi extends Pick<CallDerived, 'row' | 'phase' | 'incoming'> {
  store: CallStore;
  session: CallSession | null;
  notice: string | null;
  noticeAction: NoticeAction | null;
}

/** Back in front mid-call: no foreground service (docs/28 §9), so the mic may have been off. */
function useBackgroundNote(input: { store: CallStore; foreground: boolean; live: boolean }): void {
  const { store, foreground, live } = input;
  const was = useRef(foreground);
  useEffect(() => {
    if (foreground && !was.current && live) store.notify(t.calls.backgrounded);
    was.current = foreground;
  }, [store, foreground, live]);
}

/** The device's call and incoming rings (docs/28 §3), polled while calls are on and in front. */
export function useCallSession(input: {
  config: CallConfigView | undefined;
  rtc: () => Promise<RtcDeps | null>;
  foreground: boolean;
}): CallSessionApi {
  const client = useQueryClient();
  const reread = () => void client.invalidateQueries({ queryKey: callsKeys.all });
  const [store] = useState(() => new CallStore(mobileCalls, reread));
  const state = useSyncExternalStore(store.subscribe, store.get);
  const enabled = callsOn(input.config);
  const active = useQuery(
    activeCallsQuery({ enabled, live: state.session !== null, polling: input.foreground }),
  );
  const d = deriveCall(state, { ...activeOf(active.data), enabled });
  const live = state.session !== null && !state.session.ended;

  const iceServers = iceOf(input.config);
  const makePeer = peerMaker(input.rtc);
  useEffect(() => store.configure(makePeer, iceServers), [store, makePeer, iceServers]);
  useEffect(() => () => store.dispose(), [store]);
  useBackgroundNote({ store, foreground: input.foreground, live });

  // WhatsApp's answer, the call gone on the server, the 45 s timer, calls off (CallStore.follow).
  const { answer, gone, deadline, off } = d;
  useEffect(
    () => store.follow({ answer, gone, deadline, off }),
    [store, answer, gone, deadline, off],
  );

  const { session, notice, noticeAction } = state;
  return { store, session, row: d.row, phase: d.phase, incoming: d.incoming, notice, noticeAction };
}
