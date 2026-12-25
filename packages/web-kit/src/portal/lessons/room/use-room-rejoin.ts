import type { RoomJoinResult } from '@ab/schedule';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import type { RejoinState } from '@ab/web-kit/classroom/closing/RoomClosing';
import { classroomErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import { apiErrorCode, endedInfoOf } from '@ab/client-core';
import { portalApi } from '@ab/web-kit/portal/api';

export interface RejoinInput {
  first: RoomJoinResult;
  /** The lesson and student the card joined (none: the card's own button joins again). */
  ids: { lessonId: string; studentId: string } | null;
  /** The page's own new join, where there are no ids. */
  joinAgain?: (() => Promise<RoomJoinResult>) | undefined;
}

export interface RoomRejoin {
  join: RoomJoinResult;
  /** Rejoin straight from the closing screen, without the card. */
  rejoin: (() => void) | undefined;
  /** The same for a room that moved to another engine: without ids too, when the page can. */
  follow: (() => void) | undefined;
  state: RejoinState & { endedForAll: boolean; reopenUntil: string | null };
}

/** 410 lesson_ended: the teacher ended it for everyone, back in only if reopened in time. */
const endedForAll = (error: unknown): boolean => apiErrorCode(error) === 'lesson_ended';

type Refusal = Omit<RoomRejoin['state'], 'busy'>;

const NOT_REFUSED: Refusal = { note: null, endedForAll: false, reopenUntil: null };

function refusalOf(error: unknown): Refusal {
  if (error === null) return NOT_REFUSED;
  return endedForAll(error)
    ? { note: null, endedForAll: true, reopenUntil: endedInfoOf(error).reopenUntil }
    : { note: classroomErrorText(error), endedForAll: false, reopenUntil: null };
}

/** A fresh admission since the old token may be spent; 410 lesson_ended makes the end final. */
export function useRoomRejoin({ first, ids, joinAgain }: RejoinInput): RoomRejoin {
  const [join, setJoin] = useState(first);
  const again = useMutation({
    mutationFn: (enter: () => Promise<RoomJoinResult>) => enter(),
    onSuccess: setJoin,
  });
  const enter = ids ? () => portalApi.join(ids) : joinAgain;
  const follow = enter && (() => again.mutate(enter));
  return {
    join,
    rejoin: ids ? follow : undefined,
    follow,
    state: { busy: again.isPending, ...refusalOf(again.error) },
  };
}
