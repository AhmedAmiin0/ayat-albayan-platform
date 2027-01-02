import {
  fakeRoom,
  livekitEvents,
} from '@ab/web-kit/classroom/room/livekit/own-media/tests/fake-room.fixture';

// Test data only: livekit-client for createLivekitRoom, whose `new Room()` is the prepared room.

let next: unknown = null;

// Events read in their own names, except those the fake room emits by livekit's.
const RoomEvent = new Proxy(livekitEvents.RoomEvent, {
  get: (own, name) => Reflect.get(own, name) ?? String(name),
});
const Room = function Room() {
  return next;
};
export const livekitModule = { ...livekitEvents, Room, RoomEvent, DisconnectReason: {} };

/** The next room the page opens; `others` are in it already. */
export function prepareRoom(others: readonly { identity: string }[] = []) {
  const fake = fakeRoom();
  Object.assign(fake.room, {
    connect: () => Promise.resolve(),
    startAudio: () => Promise.resolve(),
    disconnect: () => Promise.resolve(),
    remoteParticipants: new Map(
      others.map((who) => [who.identity, { trackPublications: new Map(), ...who }]),
    ),
    canPlaybackAudio: true,
  });
  next = fake.room;
  return fake;
}
