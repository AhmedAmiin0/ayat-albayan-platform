import type { RoomEventName } from '@ab/schedule';
import { useEffect, useEffectEvent } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { reportRoomEvent } from '@ab/web-kit/classroom/room/livekit/room-events';
import type { AudioUnlock } from './use-room.types';

// A touch's pointerdown carries no user activation (its pointerup does), and a key press does.
const UNLOCK_EVENTS = ['pointerup', 'keydown'] as const;

const withNote = (notes: string[], note: string): string[] =>
  notes.includes(note) ? notes : [...notes, note];

/**
 * An Android WebView (a link opened inside WhatsApp) keeps each remote <audio> paused until play()
 * runs inside a user activation, and opening the mic does not count. So while the room's sound is
 * blocked, every tap or key anywhere asks the room to play it; it stays armed until it plays, as
 * each new speaker's element is locked again.
 */
export function useAudioUnlock({ blocked, client, join, setNotes }: AudioUnlock): void {
  const trace = useEffectEvent((event: RoomEventName) => reportRoomEvent(join, event));
  useEffect(() => {
    if (!blocked) return;
    trace('audio_blocked');
    const note = t.classroom.error.audio_failed;
    const played = () => {
      trace('audio_unblocked');
      setNotes((n) => n.filter((x) => x !== note));
    };
    const failed = () => setNotes((n) => withNote(n, note));
    const unlock = () => {
      client.current?.startAudio().then(played, failed);
    };
    UNLOCK_EVENTS.forEach((e) => document.addEventListener(e, unlock, true));
    return () => {
      UNLOCK_EVENTS.forEach((e) => document.removeEventListener(e, unlock, true));
    };
  }, [blocked, client, setNotes]);
}
