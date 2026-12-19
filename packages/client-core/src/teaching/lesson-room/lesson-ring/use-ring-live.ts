import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';
import type { RingLiveInput, RingRealtime } from './lesson-ring.types';
import { subscribeRings } from './ring-realtime';

/**
 * Keeps a ring state fresh: while a ring is going its answer re-reads it, and a one-shot timer
 * re-reads it at the next edge, because no row changes when the window opens or closes or a ring
 * runs out.
 */
export function useRingLive(realtime: RingRealtime, input: RingLiveInput): void {
  const client = useQueryClient();
  const { lessonId, ringing, nextEdgeMs } = input;
  const refresh = useEffectEvent(() => {
    void client.invalidateQueries({ queryKey: input.stateKey });
  });
  useEffect(() => {
    const onChange = () => refresh();
    const stop = ringing ? subscribeRings(realtime, { lessonId, onChange }) : undefined;
    const timer = nextEdgeMs === null ? undefined : setTimeout(onChange, nextEdgeMs);
    return () => {
      stop?.();
      clearTimeout(timer);
    };
  }, [realtime, lessonId, ringing, nextEdgeMs]);
}
