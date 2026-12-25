import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { RoomPhase } from '../model/room-phase';
import type { DeviceMemory, MediaWish } from '../model/room-types';

interface AutoJoinInput {
  phase: RoomPhase;
  devices: DeviceMemory;
  /** Opened from the lesson-started push: straight in with the microphone on. */
  direct: boolean;
  /** The family's room: the kept choice skips the preview (the staff see it every time). */
  remember: boolean;
  join: (wish: MediaWish) => void;
}

interface Entry {
  direct: boolean;
  remember: boolean;
  /** What the join button confirmed on this screen. */
  chosen: MediaWish | null;
}

/** The push: the microphone on, the camera as last chosen (off when never chosen). */
const pushWish = (remembered: MediaWish | null): MediaWish => ({
  mic: true,
  cam: remembered?.cam ?? false,
});

/**
 * What an entry without the preview turns on; null = show the preview. A rejoin takes what the
 * person last confirmed here, before the push's or an earlier lesson's choice.
 */
function autoWish(entry: Entry, remembered: MediaWish | null): MediaWish | null {
  if (!entry.direct && !entry.remember) return null;
  return entry.chosen ?? (entry.direct ? pushWish(remembered) : remembered);
}

const inPreview = (phase: RoomPhase): boolean => phase.step === 'preview';
const withNotice = (phase: RoomPhase): boolean => phase.step === 'preview' && phase.notice !== null;
/** From its first notice until this preview goes. */
const nowWaits = (phase: RoomPhase, before: boolean): boolean =>
  inPreview(phase) && (before || withNotice(phase));

/**
 * Preview first time only; only a missing permission is asked; each preview entry joins once. A
 * preview that showed a notice waits for the join button, so its own choices count, not the kept
 * ones.
 */
export function useAutoJoin({ phase, devices, direct, remember, join }: AutoJoinInput) {
  const [remembered, setRemembered] = useState<MediaWish | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void devices.load().then((wish) => {
      if (live) setRemembered(wish);
    });
    return () => {
      live = false;
    };
  }, [devices]);
  const waits = useRef(false);
  const chosen = useRef<MediaWish | null>(null);
  const enter = useEffectEvent((wish: MediaWish) => join(wish));
  useEffect(() => {
    const entry = { direct, remember, chosen: chosen.current };
    const wish = remembered === undefined ? null : autoWish(entry, remembered);
    waits.current = nowWaits(phase, waits.current);
    if (wish && inPreview(phase) && !waits.current) enter(wish);
  }, [phase, remembered, direct, remember]);
  /** The join button's choice: kept for later joins, and for a rejoin on this screen. */
  return (wish: MediaWish) => {
    chosen.current = wish;
    void devices.save(wish);
  };
}
