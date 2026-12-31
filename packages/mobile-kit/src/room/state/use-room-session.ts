import { useReducer, useRef, useState, useSyncExternalStore, type ActionDispatch } from 'react';
import type { CamMic } from '../model/mic';
import { allowedSince, nextPhase, type PhaseEvent, type RoomPhase } from '../model/room-phase';
import type { CamMicAnswer, RoomCredentials, RoomPlatform } from '../model/room-types';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import { useCamMic } from './use-cam-mic';
import { useKeepAwake } from './use-keep-awake';
import { useRoomControls } from './use-room-controls';
import { useRoomJoin } from './use-room-join';
import { useRoomLifecycle } from './use-room-lifecycle';
import { useRoomPreview } from './use-room-preview';
import { useEntry, useWish, type Wish } from './wish';

export interface RoomSessionInput {
  platform: RoomPlatform;
  target: RoomTarget;
  /** The join endpoint (a retry, or no token handed over by the press). */
  fetchJoin: (target: RoomTarget) => Promise<RoomCredentials>;
  /** The zone a refused meeting's opening is told in; the viewer's own by default. */
  tz?: string | undefined;
  /** Opened from the lesson-started push: no preview, microphone on. */
  direct?: boolean;
  /** Keep the device choice and skip the preview next time (the family's room only). */
  rememberChoice?: boolean;
  /** One's role in this room, once the join answers (a staff app decides the report save by it). */
  onJoinedAs?: (role: JoinRole | null) => void;
}

const START: RoomPhase = { step: 'checking' };

interface AnswerPorts {
  phase: RoomPhase;
  access: CamMic;
  wish: Pick<Wish, 'allowCamera'>;
  dispatch: ActionDispatch<[PhaseEvent]>;
}

/**
 * The permission step's answers: ask the phone, or skip; either moves the phase on. Once skipped,
 * an answer that still comes chooses nothing, or the preview would go in by itself.
 */
function useAnswers({ phase, access, wish, dispatch }: AnswerPorts) {
  const skipped = useRef(false);
  return {
    allow: async () => {
      const answer = await access.ask();
      if (skipped.current) return;
      if (answer.cam === 'granted') wish.allowCamera();
      dispatch({ type: 'answered', answer });
    },
    skip: () => {
      skipped.current = true;
      dispatch({ type: 'answered', answer: null, waits: allowedSince(phase, access.now()) });
    },
  };
}

/** Each permission check, on opening and back in the app, also reaches the room's devices. */
const checkedWith =
  (access: CamMic, recheck: (answer: CamMicAnswer) => void) => (now: CamMicAnswer) => {
    const answer = access.seen(now);
    recheck(answer);
    return answer;
  };

const phaseActions = (dispatch: ActionDispatch<[PhaseEvent]>) => ({
  /** One's own end for everyone (only a reopener may end): final unless reopened in time. */
  endedForAll: (reopenUntil: string | null) =>
    dispatch({ type: 'ended', reopenUntil, mayReopen: true }),
  retry: () => dispatch({ type: 'retry' }),
});

/** The room screen's whole state: its phase, LiveKit's snapshot, the preview and the controls. */
export function useRoomSession(input: RoomSessionInput) {
  const { platform, target, fetchJoin, direct = false, rememberChoice = false } = input;
  const [client] = useState(() => platform.createClient());
  const [phase, dispatch] = useReducer(nextPhase, START);
  const snap = useSyncExternalStore(client.subscribe, client.snapshot);
  const access = useCamMic(platform.media, dispatch);
  const wish = useWish({
    devices: platform.devices,
    keeps: target.kind === 'lesson',
    camAllowed: access.answer.cam === 'granted',
    direct,
    remember: rememberChoice,
  });
  const answers = useAnswers({ phase, access, wish, dispatch });
  const preview = useRoomPreview({ platform, showing: phase.step === 'preview', access, wish });
  const controls = useRoomControls({ client, platform, snap, access, wish });
  const onChecked = checkedWith(access, controls.recheck);
  useRoomLifecycle({ client, platform, dispatch, onChecked });
  const room = useRoomJoin({
    client,
    platform,
    target,
    dispatch,
    fetchJoin,
    tz: input.tz,
    allowed: access.now,
    onJoinedAs: input.onJoinedAs,
    onJoining: controls.reset,
    onLateCamera: wish.cameraOn,
    onJoined: (micOff) => void controls.joined(micOff),
  });
  const join = useEntry({ phase, wish, preview, asking: access.asking, join: room.join });
  useKeepAwake({ screen: platform.screen, live: phase.step === 'live' });
  return {
    target,
    client,
    phase,
    snap,
    preview,
    /** The choice is kept and skips the next preview: a lesson's, in the family's room. */
    remembers: rememberChoice && target.kind === 'lesson',
    controls,
    joined: room.joined,
    /** When this join went live (epoch ms): the recording pill's timer. */
    joinedAt: room.joinedAt,
    ...answers,
    join,
    leave: room.leave,
    ...phaseActions(dispatch),
  };
}
