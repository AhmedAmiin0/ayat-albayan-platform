import { useEffect, useReducer, useState } from 'react';
import { EMPTY_ASKS, shareAsks } from './model/share-asks';
import { decodeAsk, encodeAsk } from './model/share-request.codec';
import { SHARE_REQUEST_TOPIC, type ShareRequestMessage } from './model/share-request.schemas';
import type { ScreenShareInput } from './screen-share.types';

/**
 * The room's screen requests: heard while live, sent on the web room's topic. A new identity (a
 * rejoin) starts over: the teacher lists requests by identity, so the old one is never answered.
 */
export function useShareAsks(client: ScreenShareInput['client'], me: string, live: boolean) {
  const [state, dispatch] = useReducer(shareAsks, EMPTY_ASKS);
  const [was, setWas] = useState(me);
  if (was !== me) {
    setWas(me);
    dispatch({ kind: 'reset' });
  }
  useEffect(() => {
    if (!live) return undefined;
    return client.onData((packet) => {
      const msg = packet.topic === SHARE_REQUEST_TOPIC ? decodeAsk(packet.bytes) : null;
      if (msg) dispatch({ kind: 'message', msg, from: packet.from, me });
    });
  }, [client, me, live]);
  const send = (msg: ShareRequestMessage) =>
    client.sendData(encodeAsk(msg), { topic: SHARE_REQUEST_TOPIC });
  return { state, dispatch, send };
}
