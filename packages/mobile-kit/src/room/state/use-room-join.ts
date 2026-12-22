import { apiErrorCode, deviceNowMs, endedInfoOf } from '@ab/client-core';
import { useState, type ActionDispatch } from 'react';
import { mediaWish } from '../model/cam-mic';
import { takeHandoff } from '../model/join-handoff';
import type { PhaseEvent } from '../model/room-phase';
import type {
  CamMicAnswer,
  MediaWish,
  RoomClient,
  RoomCredentials,
  RoomPlatform,
} from '../model/room-types';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import { roomFailure } from './room-failure';

interface JoinInput {
  client: RoomClient;
  platform: RoomPlatform;
  target: RoomTarget;
  dispatch: ActionDispatch<[PhaseEvent]>;
  fetchJoin: (target: RoomTarget) => Promise<RoomCredentials>;
  onJoinedAs?: ((role: JoinRole | null) => void) | undefined;
  /** Before connecting: the controls start over (the front camera). */
  onJoining: () => void;
  /** Connected: the controls read the output LiveKit chose. */
  onJoined: () => void;
}

/** One's role, the chat flag and the Meet flag of the current join (null before the first one). */
/** The token reads the room's book pages (docs/74), so it is kept with the join answer. */
type JoinedAs = Pick<RoomCredentials, 'role' | 'chat' | 'meet' | 'token' | 'endOpensAt'>;

/** A refusal that means the lesson was ended for everyone (410 lesson_ended). */
const endedForAll = (e: unknown): boolean => apiErrorCode(e) === 'lesson_ended';

/** The ended screen learns from the refusal until when the room may still reopen. */
const refusalEvent = (e: unknown): PhaseEvent =>
  endedForAll(e)
    ? { type: 'ended', reopenUntil: endedInfoOf(e).reopenUntil }
    : { type: 'failed', message: roomFailure(e) };

/**
 * Joining and leaving: the handed-over token (else the join endpoint), the audio session, the
 * connect with only what was allowed. Never an output forced: LiveKit keeps a headset.
 */
export function useRoomJoin(input: JoinInput) {
  const { client, platform, target, dispatch, fetchJoin } = input;
  const [joined, setJoined] = useState<JoinedAs | null>(null);
  const [joinedAt, setJoinedAt] = useState<number | null>(null);
  const join = async (answer: CamMicAnswer, wanted: MediaWish) => {
    dispatch({ type: 'join' });
    input.onJoining();
    try {
      const creds = takeHandoff(target) ?? (await fetchJoin(target));
      const { role, chat, meet, token, endOpensAt } = creds;
      setJoined({ role, chat, meet, token, endOpensAt });
      input.onJoinedAs?.(creds.role);
      await platform.audio.start();
      await client.connect(creds, mediaWish(answer, wanted));
      dispatch({ type: 'joined' });
      setJoinedAt(deviceNowMs());
      input.onJoined();
    } catch (e) {
      client.disconnect();
      void platform.audio.stop();
      dispatch(refusalEvent(e));
    }
  };
  const leave = () => {
    dispatch({ type: 'leave' });
    client.disconnect();
    void platform.audio.stop();
  };
  return { joined, joinedAt, join, leave };
}
