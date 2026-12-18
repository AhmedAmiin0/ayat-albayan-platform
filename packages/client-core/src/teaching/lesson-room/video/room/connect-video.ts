import { roundPosition, type VideoMessage } from '@ab/shared/video';
import type { PresenceListener } from '../../mushaf/room';
import { SYNC_WAIT_MS, TICK_MS, isLeader, videoAnswererOf, type VideoSender } from '../model';
import type { VideoStore } from '../store/video-store.types';
import type { VideoRoomPort } from './video-room.port';

interface Wire {
  video: VideoStore;
  port: VideoRoomPort;
  room: Map<string, VideoSender>;
}

const answererFor = ({ video, room }: Wire, asker: string): string | null =>
  videoAnswererOf([...room.values()], { asker, owner: video.state.getState().owner });

const answers = (wire: Wire, asker: string): boolean =>
  answererFor(wire, asker) === wire.video.me.identity;

function syncOf(video: VideoStore): VideoMessage {
  const { source, on, studentPerm } = video.state.getState();
  return { t: 'sync', s: source, pos: roundPosition(video.position()), on, st: studentPerm };
}

/** The opener keeps the room in time; once it left, the first leader the room picks does. */
function ticks(wire: Wire): boolean {
  const { owner, on, source } = wire.video.state.getState();
  const me = wire.video.me;
  const lead = owner === null && isLeader(me.role) && answererFor(wire, '') === me.identity;
  return on && source !== null && (owner === me.identity || lead);
}

const answer = (wire: Wire, to: string): void => wire.port.send(syncOf(wire.video), [to]);

const presenceOf =
  (wire: Wire): PresenceListener =>
  (event) => {
    const { who } = event;
    if (event.t === 'left') {
      wire.room.delete(who.identity);
      wire.video.forget(who.identity);
      return;
    }
    wire.room.set(who.identity, who);
    // A guardian's token cannot ask, so a newcomer gets the video unasked.
    if (event.t === 'joined' && answers(wire, who.identity)) answer(wire, who.identity);
  };

/**
 * Asks the room for its video. When nothing answers or changes it in 5 s (a stop missed while
 * away, its opener gone), what this viewer still shows is stale and the stage clears.
 */
function ask(wire: Wire): () => void {
  if (answererFor(wire, wire.video.me.identity) === null) return () => undefined;
  wire.video.asked();
  wire.port.send({ t: 'sync-request' });
  let changed = false;
  const offChange = wire.video.state.subscribe(() => void (changed = true));
  // The window for a family seat's answer closes either way, so a later sync is never taken.
  const wait = setTimeout(() => {
    offChange();
    if (changed) wire.video.settled();
    else wire.video.clear();
  }, SYNC_WAIT_MS);
  return () => {
    clearTimeout(wait);
    offChange();
  };
}

/**
 * Puts the video store on the room: what arrives goes to the store, what this viewer does goes
 * out, one participant answers each sync-request and each newcomer, and the opener ticks every
 * 10 s while playing. Returns the disconnect.
 */
export function connectVideo(video: VideoStore, port: VideoRoomPort): () => void {
  const wire: Wire = { video, port, room: new Map([[video.me.identity, video.me]]) };
  const offPresence = port.presence(presenceOf(wire));
  const stopWaiting = ask(wire);
  const offIn = port.subscribe((msg, from) => {
    if (msg.t === 'sync-request' && answers(wire, from.identity)) answer(wire, from.identity);
    else video.receive(msg, from);
  });
  const offOut = video.onSend((msg) => port.send(msg));
  // A heartbeat between peers, not a poll: LiveKit has no shared clock to play against.
  const timer = setInterval(() => {
    if (ticks(wire)) port.send({ t: 'tick', pos: roundPosition(video.position()), on: true });
  }, TICK_MS);
  return () => {
    stopWaiting();
    clearInterval(timer);
    offPresence();
    offIn();
    offOut();
  };
}
