import { apiErrorCode, deviceNowMs, endedInfoOf } from '@ab/client-core';
import { useState, type ActionDispatch } from 'react';
import { mediaWish } from '../model/cam-mic';
import { takeHandoff } from '../model/join-handoff';
import { joinProblem } from '../model/mic';
import type { CamMic, MicProblem, MicTurn } from '../model/mic';
import { closedBy, type PhaseEvent } from '../model/room-phase';
import type { MediaWish, RoomClient, RoomCredentials, RoomPlatform } from '../model/room-types';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import { roomFailure } from './room-failure';
import type { RefusedRoom } from './room-failure.types';

interface JoinInput {
  client: RoomClient;
  platform: RoomPlatform;
  target: RoomTarget;
  dispatch: ActionDispatch<[PhaseEvent]>;
  /** The phone's newest answer, read before and after connecting. */
  allowed: CamMic['now'];
  fetchJoin: (target: RoomTarget) => Promise<RoomCredentials>;
  tz?: string | undefined;
  onJoinedAs?: ((role: JoinRole | null) => void) | undefined;
  /** Before connecting: the controls start over (the front camera). */
  onJoining: () => void;
  /** The camera was allowed while connecting, so it comes on after all. */
  onLateCamera: () => void;
  /** Connected: the controls read the output LiveKit chose, and why the microphone is off. */
  onJoined: (micOff: MicProblem | null) => void;
}

/** One's role, the chat flag and the Meet flag of the current join (null before the first one). */
/** The token reads the room's book pages (docs/74), so it is kept with the join answer. */
type JoinedAs = Pick<RoomCredentials, 'role' | 'chat' | 'meet' | 'token' | 'endOpensAt'>;

/** A refusal that means the lesson was ended for everyone (410 lesson_ended). */
const endedForAll = (e: unknown): boolean => apiErrorCode(e) === 'lesson_ended';

/** The ended screen learns from the refusal until when, and whether this joiner, may reopen. */
const refusalEvent = (e: unknown, room: RefusedRoom): PhaseEvent =>
  endedForAll(e)
    ? { type: 'ended', ...endedInfoOf(e) }
    : { type: 'failed', message: roomFailure(e, room) };

/**
 * Joining and leaving: the handed-over token (else the join endpoint), the audio session, the
 * connect with only what was allowed. Never an output forced: LiveKit keeps a headset.
 */
export function useRoomJoin(input: JoinInput) {
  const { client, platform, target, dispatch, fetchJoin, allowed } = input;
  const [joined, setJoined] = useState<JoinedAs | null>(null);
  const [joinedAt, setJoinedAt] = useState<number | null>(null);
  /**
   * Allowed while the room connected: on now, as it was wanted at the press. Both start at once:
   * after a wait the room may be over, or the person may have turned one off again.
   */
  const catchUp = async (before: MediaWish, wanted: MediaWish) => {
    const late = mediaWish(allowed(), wanted);
    if (late.cam && !before.cam) {
      input.onLateCamera();
      void client.setCamera(true);
    }
    return late.mic && !before.mic ? client.setMic(true) : null;
  };
  /** The room closed during that late try, which is no microphone problem. */
  const lostSince = (late: MicTurn | null) =>
    late !== null && closedBy(client.snapshot().status) !== undefined;
  const join = async (wanted: MediaWish) => {
    dispatch({ type: 'join' });
    input.onJoining();
    try {
      const creds = takeHandoff(target) ?? (await fetchJoin(target));
      const { role, chat, meet, token, endOpensAt } = creds;
      setJoined({ role, chat, meet, token, endOpensAt });
      input.onJoinedAs?.(creds.role);
      await platform.audio.start();
      const before = mediaWish(allowed(), wanted);
      const turn = await client.connect(creds, before);
      dispatch({ type: 'joined' });
      setJoinedAt(deviceNowMs());
      const late = await catchUp(before, wanted);
      if (!lostSince(late)) input.onJoined(joinProblem(allowed(), wanted, late ?? turn));
    } catch (e) {
      client.disconnect();
      void platform.audio.stop();
      dispatch(refusalEvent(e, { kind: target.kind, tz: input.tz }));
    }
  };
  const leave = () => {
    dispatch({ type: 'leave' });
    client.disconnect();
    void platform.audio.stop();
  };
  return { joined, joinedAt, join, leave };
}
