import type { RoomEventName } from '@ab/schedule';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { reportRoomEvent } from '@ab/web-kit/classroom/room/livekit/room-events';
import type { AudioPlay, AudioUnlock } from './use-room.types';

// A touch's pointerdown carries no user activation (its pointerup does), and a key press does.
const UNLOCK_EVENTS = ['pointerup', 'keydown'] as const;

const traceOf = (blocked: boolean): RoomEventName =>
  blocked ? 'audio_blocked' : 'audio_unblocked';

/**
 * An Android WebView (a link opened inside WhatsApp) keeps each remote <audio> paused until play()
 * runs inside a user activation, and opening the mic does not count. So while the room's sound is
 * blocked, every tap or key anywhere asks the room to play it; it stays armed until it plays, as
 * each new speaker's element is locked again.
 */
export function useAudioUnlock({ blocked, client, join }: AudioUnlock): AudioPlay {
  const [failed, setFailed] = useState(false);
  const traced = useRef(false);
  const trace = useEffectEvent((event: RoomEventName) => reportRoomEvent(join, event));
  const play = () => {
    client.current?.startAudio().then(
      () => setFailed(false),
      () => setFailed(true),
    );
  };
  const unlock = useEffectEvent(play);

  // Each change is traced, whatever played the sound: a tap, or livekit once the mic opened.
  useEffect(() => {
    if (blocked === traced.current) return;
    traced.current = blocked;
    trace(traceOf(blocked));
  }, [blocked]);

  useEffect(() => {
    if (!blocked) return;
    const tap = () => unlock();
    UNLOCK_EVENTS.forEach((e) => document.addEventListener(e, tap, true));
    return () => {
      UNLOCK_EVENTS.forEach((e) => document.removeEventListener(e, tap, true));
      // The next time the sound is held back starts without this time's refusal.
      setFailed(false);
    };
  }, [blocked]);

  return { failed, play };
}
