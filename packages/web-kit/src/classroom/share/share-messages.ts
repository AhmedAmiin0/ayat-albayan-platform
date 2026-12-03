import { jsonText } from '@ab/core';
import { canGrantShare, type JoinRole } from '@ab/schedule';
import { z } from 'zod';

/** Share, draw and open-board requests go on the reliable data channel. */
export const SHARE_TOPIC = 'share-request';

/** What a guest asks the staff for. */
export const REQUEST_KINDS = ['screen', 'draw', 'open'] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

/** A staff deny names the guest so every staff member clears it. */
export type ShareMessage =
  | { t: 'request'; what: RequestKind }
  | { t: 'deny'; who: string; what: RequestKind };

export function encodeShare(msg: ShareMessage): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(msg));
}

/** Absent (an older client, screen requests only) reads as 'screen'; anything unknown is junk. */
const kindSchema = z.enum(REQUEST_KINDS).default('screen');

const shareSchema = jsonText(
  z.discriminatedUnion('t', [
    z.object({ t: z.literal('request'), what: kindSchema }),
    z.object({ t: z.literal('deny'), who: z.string(), what: kindSchema }),
  ]),
);

export function decodeShare(bytes: Uint8Array): ShareMessage | null {
  try {
    return shareSchema.safeParse(new TextDecoder().decode(bytes)).data ?? null;
  } catch {
    return null;
  }
}

export type MineState = 'idle' | 'pending' | 'denied';

export interface PendingRequest {
  identity: string;
  what: RequestKind;
}

export interface ShareState {
  /** Guests waiting for an answer, oldest first (staff side). */
  pending: PendingRequest[];
  /** My own requests, per kind (guest side). */
  mine: Record<RequestKind, MineState>;
}

export const EMPTY_SHARE: ShareState = {
  pending: [],
  mine: { screen: 'idle', draw: 'idle', open: 'idle' },
};

export type ShareInput =
  | {
      kind: 'message';
      msg: ShareMessage;
      from: { identity: string; role: JoinRole | null };
      me: string;
    }
  | { kind: 'asked'; what: RequestKind }
  | { kind: 'granted'; what: RequestKind }
  | { kind: 'dismissed' }
  | { kind: 'settled'; identity: string; what: RequestKind };

const same = (a: PendingRequest, b: PendingRequest): boolean =>
  a.identity === b.identity && a.what === b.what;
const setMine = (state: ShareState, what: RequestKind, to: MineState): ShareState =>
  state.mine[what] === to ? state : { ...state, mine: { ...state.mine, [what]: to } };

function dismissed(state: ShareState): ShareState {
  const mine = { ...state.mine };
  for (const k of REQUEST_KINDS) if (mine[k] === 'denied') mine[k] = 'idle';
  return REQUEST_KINDS.some((k) => state.mine[k] === 'denied') ? { ...state, mine } : state;
}

/** Per session, nothing stored; only guest requests and staff denies (token metadata) count. */
export function shareReducer(state: ShareState, input: ShareInput): ShareState {
  if (input.kind === 'asked')
    return state.mine[input.what] === 'pending' ? state : setMine(state, input.what, 'pending');
  if (input.kind === 'granted') return setMine(state, input.what, 'idle');
  if (input.kind === 'dismissed') return dismissed(state);
  if (input.kind === 'settled')
    return { ...state, pending: state.pending.filter((p) => !same(p, input)) };
  return onMessage(state, input);
}

type MessageInput = Extract<ShareInput, { kind: 'message' }>;

function onRequest(state: ShareState, req: PendingRequest, role: JoinRole | null): ShareState {
  if (role !== 'guest' || state.pending.some((p) => same(p, req))) return state;
  return { ...state, pending: [...state.pending, req] };
}

function onDeny(
  state: ShareState,
  input: MessageInput,
  msg: Extract<ShareMessage, { t: 'deny' }>,
): ShareState {
  if (!canGrantShare(input.from.role, 'guest')) return state;
  const pending = state.pending.filter((p) => !same(p, { identity: msg.who, what: msg.what }));
  const denied = msg.who === input.me && state.mine[msg.what] === 'pending';
  return { ...(denied ? setMine(state, msg.what, 'denied') : state), pending };
}

function onMessage(state: ShareState, input: MessageInput): ShareState {
  const { msg, from } = input;
  if (msg.t === 'request')
    return onRequest(state, { identity: from.identity, what: msg.what }, from.role);
  return onDeny(state, input, msg);
}
