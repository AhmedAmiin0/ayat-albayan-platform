import { roundPosition, type VideoMessage } from '@ab/shared/video';
import { createStore } from 'zustand/vanilla';
import {
  initialVideoState,
  isLeader,
  ownerLeft,
  positionAt,
  reduceVideo,
  type VideoSender,
} from '../model';
import type { VideoProbe, VideoSink, VideoStore } from './video-store.types';

const performanceClock = (): number => performance.now();

/** One store per room instance and viewer; `clock` is the local ms clock (a test seam). */
export function createVideoStore(me: VideoSender, clock = performanceClock): VideoStore {
  const state = createStore(() => initialVideoState());
  const sinks = new Set<VideoSink>();
  let probe: VideoProbe | null = null;
  // Own actions pass the receivers' rules, so what is refused here is neither applied nor sent.
  const act = (msg: VideoMessage) => {
    const before = state.getState();
    const after = reduceVideo(before, { msg, from: me, now: clock() });
    if (after === before) return;
    state.setState(after, true);
    sinks.forEach((sink) => sink(msg));
  };
  const at = (pos: number) => roundPosition(pos);
  return {
    me,
    state,
    now: clock,
    open: (s) => act({ t: 'open', s, pos: 0 }),
    play: (pos) => act({ t: 'play', pos: at(pos) }),
    pause: (pos) => act({ t: 'pause', pos: at(pos) }),
    seek: (pos) => act({ t: 'seek', pos: at(pos) }),
    stop: () => act({ t: 'stop' }),
    setStudentPerm: (on) => act({ t: 'perm', student: on }),
    receive: (msg, from) => {
      const input = { msg, from, now: clock(), leadsHere: isLeader(me.role) };
      state.setState((s) => reduceVideo(s, input), true);
    },
    forget: (identity) => state.setState((s) => ownerLeft(s, identity), true),
    clear: () => state.setState((s) => initialVideoState(s.studentPerm), true),
    asked: () => state.setState((s) => ({ ...s, awaiting: true }), true),
    settled: () => state.setState((s) => (s.awaiting ? { ...s, awaiting: false } : s), true),
    onSend: (sink) => {
      sinks.add(sink);
      return () => void sinks.delete(sink);
    },
    setProbe: (next) => void (probe = next),
    position: () => probe?.() ?? positionAt(state.getState(), clock()),
  };
}
