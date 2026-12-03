import { describe, expect, it } from 'vitest';
import type { RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';
import { roomHub } from '@ab/web-kit/classroom/room/livekit/livekit-room/room-hub';

const me = {
  identity: 'me',
  isLocal: true,
  isSpeaking: false,
  isMicrophoneEnabled: false,
  isCameraEnabled: false,
  isScreenShareEnabled: false,
  trackPublications: new Map(),
};
const aRoom = () => ({
  localParticipant: me,
  remoteParticipants: new Map(),
  canPlaybackAudio: true,
});

describe('roomHub', () => {
  it('starts connecting with the empty snapshot until something changes', () => {
    const hub = roomHub(aRoom());
    expect(hub.last().status).toBe('connecting');
    hub.emit();
    expect(hub.last().status).toBe('connecting');
  });

  it('tells every listener each new status, and stops after unsubscribe', () => {
    const hub = roomHub(aRoom());
    const seen: RoomSnapshot['status'][] = [];
    const off = hub.subscribe((s) => seen.push(s.status));
    hub.setStatus('connected');
    off();
    hub.setStatus('ended');
    expect(seen).toEqual(['connected']);
    expect(hub.last().status).toBe('ended');
  });

  it('marks the active speakers and keeps the status', () => {
    const hub = roomHub(aRoom());
    hub.setStatus('reconnecting');
    hub.setSpeaking(new Set(['me']));
    expect(hub.last().status).toBe('reconnecting');
    expect(hub.last().tiles[0]?.speaking).toBe(true);
  });
});
