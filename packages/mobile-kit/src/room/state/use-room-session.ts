import { useReducer, useState, useSyncExternalStore, type ActionDispatch } from 'react';
import { nextPhase, type PhaseEvent, type RoomPhase } from '../model/room-phase';
import type { MediaWish, RoomCredentials, RoomPlatform } from '../model/room-types';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import { useAutoJoin } from './use-auto-join';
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
  platform: RoomPlatform;
  preview: Pick<ReturnType<typeof useRoomPreview>, 'setAnswer'>;
  dispatch: ActionDispatch<[PhaseEvent]>;
}

/** The permission step's answer: ask the phone (or skip), keep a grant, move the phase on. */
const answerWith =
  ({ platform, preview, dispatch }: AnswerPorts) =>
  async (ask: boolean) => {
    const got = ask ? await platform.media.ask() : null;
    if (got) preview.setAnswer(got);
    dispatch({ type: 'answered', answer: got });
  };

/** The room screen's whole state: its phase, LiveKit's snapshot, the preview and the controls. */
export function useRoomSession(input: RoomSessionInput) {
  const { platform, target, fetchJoin, direct = false, rememberChoice = false } = input;
  const [client] = useState(() => platform.createClient());
  const [phase, dispatch] = useReducer(nextPhase, START);
  const snap = useSyncExternalStore(client.subscribe, client.snapshot);
  const preview = useRoomPreview(platform, phase.step === 'preview');
  const controls = useRoomControls(client, platform.audio, snap);
  useRoomLifecycle({ client, platform, dispatch, onChecked: preview.setAnswer });
  const room = useRoomJoin({
    client,
    platform,
    target,
    dispatch,
    fetchJoin,
    onJoinedAs: input.onJoinedAs,
    onJoining: controls.reset,
    onJoined: () => void controls.syncOutput(),
  });
  const joinWith = (wish: MediaWish) => room.join(preview.answer, wish);
  useAutoJoin({
    phase,
    devices: platform.devices,
    direct,
    remember: rememberChoice,
    join: (w) => void joinWith(w),
  });
  useKeepAwake({ screen: platform.screen, live: phase.step === 'live' });
  const answer = answerWith({ platform, preview, dispatch });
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
    allow: () => answer(true),
    skip: () => answer(false),
    /** The preview's choice is kept for later joins, and the push reads it too. */
    join: async () => {
      void platform.devices.save(preview.wanted);
      await joinWith(preview.wanted);
    },
    leave: room.leave,
    /** One's own end for everyone (only a reopener may end): final unless reopened in time. */
    endedForAll: (reopenUntil: string | null) =>
      dispatch({ type: 'ended', reopenUntil, mayReopen: true }),
    retry: () => dispatch({ type: 'retry' }),
  };
}
