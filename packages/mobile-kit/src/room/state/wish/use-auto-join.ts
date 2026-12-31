import { useEffect, useEffectEvent, useRef } from 'react';
import type { RoomPhase } from '../../model/room-phase';
import type { Wish } from './wish.types';

interface AutoJoinInput {
  phase: RoomPhase;
  wish: Pick<Wish, 'ready' | 'straight'>;
  /** The phone refuses something that is wanted, so the preview shows a notice. */
  refused: boolean;
  join: () => void;
}

const inPreview = (phase: RoomPhase): boolean => phase.step === 'preview';
const stops = (phase: RoomPhase, refused: boolean): boolean =>
  phase.step === 'preview' && ((phase.asked && refused) || phase.waits === true);
/** From its first notice until this preview goes. */
const nowWaits = (phase: RoomPhase, refused: boolean, before: boolean): boolean =>
  inPreview(phase) && (before || stops(phase, refused));

/**
 * Preview first time only; only a missing permission is asked; each preview entry joins once. A
 * preview that showed a notice after the phone was asked waits for the join button, and so does one
 * where a device was allowed while the person went on without it.
 */
export function useAutoJoin({ phase, wish, refused, join }: AutoJoinInput) {
  const { ready, straight } = wish;
  const waits = useRef(false);
  const enter = useEffectEvent(join);
  useEffect(() => {
    if (!ready) return;
    waits.current = nowWaits(phase, refused, waits.current);
    if (straight && inPreview(phase) && !waits.current) enter();
  }, [phase, ready, straight, refused]);
}
