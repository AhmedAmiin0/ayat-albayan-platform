import { useReducer, useState, useSyncExternalStore, type ActionDispatch } from 'react';
import type { CamMic } from '../model/mic.types';
import { nextPhase, type PhaseEvent, type RoomPhase } from '../model/room-phase';
import type {
  CamMicAnswer,
  MediaAnswer,
  MediaWish,
  RoomCredentials,
  RoomPlatform,
} from '../model/room-types';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import { useAutoJoin } from './use-auto-join';
import { useCamMic } from './use-cam-mic';
import { useKeepAwake } from './use-keep-awake';
import { useRoomControls } from './use-room-controls';
import { useRoomJoin } from './use-room-join';
import { useRoomLifecycle } from './use-room-lifecycle';
import { useRoomPreview } from './use-room-preview';

export interface RoomSessionInput {
  platform: RoomPlatform;
  target: RoomTarget;
  /** The join endpoint (a retry, or no token handed over by the press). */
  fetchJoin: (target: RoomTarget) => Promise<RoomCredentials>;
  /** Opened from the lesson-started push: no preview, microphone on. */
  direct?: boolean;
  /** Keep the device choice and skip the preview next time (the family's room only). */
  rememberChoice?: boolean;
  /** One's role in this room, once the join answers (a staff app decides the report save by it). */
  onJoinedAs?: (role: JoinRole | null) => void;
}

const START: RoomPhase = { step: 'checking' };

interface AnswerPorts {
  access: CamMic;
  dispatch: ActionDispatch<[PhaseEvent]>;
}

/** The permission step's answers: ask the phone, or skip; either moves the phase on. */
const answers = ({ access, dispatch }: AnswerPorts) => ({
  allow: async () => dispatch({ type: 'answered', answer: await access.ask() }),
  skip: () => dispatch({ type: 'answered', answer: null }),
});

/** Each permission check, on opening and back in the app, also reaches the room's microphone. */
const checkedWith =
  (access: CamMic, recheckMic: (mic: MediaAnswer) => void) => (now: CamMicAnswer) => {
    const answer = access.seen(now);
    recheckMic(answer.mic);
    return answer;
  };

/** The room screen's whole state: its phase, LiveKit's snapshot, the preview and the controls. */
export function useRoomSession(input: RoomSessionInput) {
  const { platform, target, fetchJoin, direct = false, rememberChoice = false } = input;
  const [client] = useState(() => platform.createClient());
  const [phase, dispatch] = useReducer(nextPhase, START);
  const snap = useSyncExternalStore(client.subscribe, client.snapshot);
  const access = useCamMic(platform.media, dispatch);
  const preview = useRoomPreview(platform, phase.step === 'preview', access);
  const controls = useRoomControls({ client, platform, snap, access });
  const onChecked = checkedWith(access, controls.recheckMic);
  useRoomLifecycle({ client, platform, dispatch, onChecked });
  const room = useRoomJoin({
    client,
    platform,
    target,
    dispatch,
    fetchJoin,
    onJoinedAs: input.onJoinedAs,
    onJoining: controls.reset,
    onJoined: (micOff) => void controls.joined(micOff),
  });
  const joinWith = (wish: MediaWish) => room.join(access.answer, wish);
  const keepChoice = useAutoJoin({
    phase,
    devices: platform.devices,
    direct,
    remember: rememberChoice,
    join: (w) => void joinWith(w),
  });
  useKeepAwake({ screen: platform.screen, live: phase.step === 'live' });
  return {
    target,
    client,
    phase,
    snap,
    preview,
    controls,
    joined: room.joined,
    /** When this join went live (epoch ms): the recording pill's timer. */
    joinedAt: room.joinedAt,
    ...answers({ access, dispatch }),
    join: async () => {
      keepChoice(preview.wanted);
      await joinWith(preview.wanted);
    },
    leave: room.leave,
    /** One's own end for everyone (only a reopener may end): final unless reopened in time. */
    endedForAll: (reopenUntil: string | null) =>
      dispatch({ type: 'ended', reopenUntil, mayReopen: true }),
    retry: () => dispatch({ type: 'retry' }),
  };
}
