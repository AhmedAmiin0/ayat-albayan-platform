import type { CamMicAnswer, RoomStatus } from './room-types';

/** `endedAll` is certain: a 410 lesson_ended join or one's own end for everyone. */
export type ClosedWhy = 'left' | 'ended' | 'endedAll' | 'dropped' | 'removed' | 'duplicate';

/** The room screen's steps (docs/35 §3): explain → preview → joining → live, or failed / closed. */
export type RoomPhase =
  | { step: 'checking' }
  /** answer: what the phone allowed as this step opened. */
  | { step: 'permission'; answer: CamMicAnswer }
  /**
   * asked: the phone answered a question about its devices, so a refusal is worth a look; waits:
   * no way in without the join button.
   */
  | { step: 'preview'; asked: boolean; waits?: boolean }
  | { step: 'joining' }
  | { step: 'live' }
  | { step: 'failed'; message: string }
  /**
   * endedAll only: reopenUntil, the lesson's end while it may still reopen, else null; mayReopen,
   * the server named this joiner as one who may reopen it.
   */
  | { step: 'closed'; why: ClosedWhy; reopenUntil?: string | null; mayReopen?: boolean };

export type PhaseEvent =
  | { type: 'checked'; answer: CamMicAnswer }
  | { type: 'answered'; answer: CamMicAnswer | null; waits?: boolean }
  | { type: 'join' }
  | { type: 'joined' }
  | { type: 'failed'; message: string }
  /** A 410 lesson_ended join, or one's own end for everyone: final unless reopened in time. */
  | { type: 'ended'; reopenUntil: string | null; mayReopen: boolean }
  /** The permissions read again: back in the app, or asked from the preview. */
  | { type: 'rechecked' }
  | { type: 'status'; status: RoomStatus }
  | { type: 'leave' }
  | { type: 'retry' };

/** Then nothing is asked: a lesson opens on the preview, or straight in. */
export const bothGranted = (a: CamMicAnswer) => a.mic === 'granted' && a.cam === 'granted';

/**
 * A device allowed since the permission step opened. «Continue without them» then waits in the
 * preview for the join.
 */
export const allowedSince = (phase: RoomPhase, now: CamMicAnswer): boolean =>
  phase.step === 'permission' &&
  (['mic', 'cam'] as const).some(
    (device) => phase.answer[device] !== 'granted' && now[device] === 'granted',
  );

const CLOSING: Partial<Record<RoomStatus, ClosedWhy>> = {
  ended: 'ended',
  dropped: 'dropped',
  removed: 'removed',
  duplicate: 'duplicate',
};

/** Why LiveKit closed the room, from its status; undefined while the room is open. */
export const closedBy = (status: RoomStatus): ClosedWhy | undefined => CLOSING[status];

type Step = RoomPhase['step'];

interface Rule<E> {
  /** The steps the event may move from; any other step ignores it (a late or duplicate event). */
  from: readonly Step[];
  /** The step it moves to; null = stay. */
  to: (event: E) => RoomPhase | null;
}

type Rules = { [K in PhaseEvent['type']]: Rule<Extract<PhaseEvent, { type: K }>> };

const RULES: Rules = {
  checked: {
    from: ['checking'],
    to: ({ answer }) =>
      bothGranted(answer) ? { step: 'preview', asked: false } : { step: 'permission', answer },
  },
  answered: {
    from: ['permission'],
    to: (e) => ({ step: 'preview', asked: e.answer !== null, waits: e.waits }),
  },
  join: { from: ['preview'], to: () => ({ step: 'joining' }) },
  joined: { from: ['joining'], to: () => ({ step: 'live' }) },
  failed: { from: ['joining'], to: (e) => ({ step: 'failed', message: e.message }) },
  ended: {
    from: ['joining', 'live', 'closed'],
    to: (e) => ({
      step: 'closed',
      why: 'endedAll',
      reopenUntil: e.reopenUntil,
      mayReopen: e.mayReopen,
    }),
  },
  rechecked: {
    from: ['preview'],
    to: () => ({ step: 'preview', asked: true }),
  },
  // Only from live: a disconnect after our own leave stays `left`.
  status: {
    from: ['live'],
    to: (e) => {
      const why = closedBy(e.status);
      return why ? { step: 'closed', why } : null;
    },
  },
  leave: {
    from: ['checking', 'permission', 'preview', 'joining', 'live', 'failed'],
    to: () => ({ step: 'closed', why: 'left' }),
  },
  retry: { from: ['failed', 'closed'], to: () => ({ step: 'preview', asked: false }) },
};

/**
 * Pure: a step never goes back on a late event (a status after leaving, a join answer after
 * failing).
 */
export function nextPhase(phase: RoomPhase, event: PhaseEvent): RoomPhase {
  const rule = RULES[event.type] as Rule<PhaseEvent>;
  return rule.from.includes(phase.step) ? (rule.to(event) ?? phase) : phase;
}
