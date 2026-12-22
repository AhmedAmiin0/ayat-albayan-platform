import { roomEndedRefusalSchema, type RoomEndedRefusal } from '@ab/schedule';
import type { ChannelCard } from '@ab/shared';
import { ApiError } from '../../../core/http';
import type { EndedOffer } from './room-reopen.schemas';
import type { EndedFacts, EndedInfo } from './room-reopen.types';

/** Milliseconds from the server's now to a server instant; 0 once passed or when there is none. */
export const msUntil = (at: string | null | undefined, serverNowMs: number): number =>
  at ? Math.max(0, Date.parse(at) - serverNowMs) : 0;

const whileRunning = (f: EndedFacts): EndedOffer => {
  if (f.reopened) return 'rejoin';
  return f.mayReopen ? 'reopen' : 'retry';
};

/** After the lesson time the ended screen stays as it always was. */
export const endedOffer = (f: EndedFacts): EndedOffer => (f.running ? whileRunning(f) : 'none');

const refusalOf = (e: unknown): RoomEndedRefusal | null => {
  const body = roomEndedRefusalSchema.safeParse(e instanceof ApiError ? e.body : undefined);
  return body.success ? body.data : null;
};

/** A 410 lesson_ended's reopen window and right; an older server or any other error gives none. */
export function endedInfoOf(e: unknown): EndedInfo {
  const data = refusalOf(e);
  return { reopenUntil: data?.reopen_until ?? null, mayReopen: data?.may_reopen ?? false };
}

/** A 410 lesson_ended that may still reopen: open the room, whose ended screen offers the way. */
export const stillReopenable = (e: unknown): boolean => endedInfoOf(e).reopenUntil !== null;

/** A first join: null for a lesson ended that may still reopen (the room opens), else as it was. */
export const unlessReopenable = <T>(join: Promise<T>): Promise<T | null> =>
  join.catch((e: unknown) => {
    if (!stillReopenable(e)) throw e;
    return null;
  });

/** A reopened card of this lesson: the ended screen offers the way back in at once. */
export const reopenedIn = (card: ChannelCard | null, lessonId: string): boolean =>
  card?.type === 'lesson_reopened' && card.lesson_id === lessonId;
