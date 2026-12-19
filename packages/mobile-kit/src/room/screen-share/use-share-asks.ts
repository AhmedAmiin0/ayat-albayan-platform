import { useEffect, useReducer } from 'react';
import { EMPTY_ASKS, shareAsks } from './model/share-asks';
import { decodeAsk, encodeAsk } from './model/share-request.codec';
import { SHARE_REQUEST_TOPIC, type ShareRequestMessage } from './model/share-request.schemas';
import type { ScreenShareInput } from './screen-share.types';

/** The room's screen requests: heard while live, sent on the web room's topic. */
export function useShareAsks(client: ScreenShareInput['client'], me: string, live: boolean) {
  const [state, dispatch] = useReducer(shareAsks, EMPTY_ASKS);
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
