import { appSideSchema, type AppSide } from '@ab/catalog';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ENGINE_LOAD } from '@ab/web-kit/classroom/room/engine';
import { z } from 'zod';

const E = t.classroom.error;

export interface ConnectFailure {
  /** The join's LiveKit URL (LIVEKIT_URL on the API); '' in a room on Agora. */
  url: string;
  error: unknown;
  /** location.protocol of this page. */
  pageProtocol: string;
  side: AppSide;
  /** The device had a network as the join failed. */
  online: boolean;
}

type Words = (at: ConnectFailure) => string;

const unreachable: Words = () => E.server_unreachable;

const byNetwork = z.object({ online: z.string(), offline: z.string() }).readonly();

/**
 * A reload brings the family back to its page, not into the room: it joins from the card there, a
 * lesson's or a meeting's.
 */
const NOT_LOADED = z.record(appSideSchema, byNetwork).readonly().decode({
  staff: { online: E.engine_load, offline: E.engine_load_offline },
  family: { online: E.engine_load_family, offline: E.engine_load_offline_family },
});
const notLoaded: Words = ({ side, online }) => NOT_LOADED[side][online ? 'online' : 'offline'];

/** Agora's codes for a server that gave no answer, or that this network cannot hold a call with. */
const AGORA_UNREACHABLE = [
  'CAN_NOT_GET_GATEWAY_SERVER',
  'CAN_NOT_GET_PROXY_SERVER',
  'VOID_GATEWAY_ADDRESS',
  'NETWORK_ERROR',
  'NETWORK_TIMEOUT',
  'NETWORK_RESPONSE_ERROR',
  'TIMEOUT',
  'API_INVOKE_TIMEOUT',
  'WS_ABORT',
  'WS_DISCONNECT',
  'WS_ERR',
  'ICE_FAILED',
  'PC_CLOSED',
];

/** What went wrong by the SDK's reason (livekit's ConnectionError, Agora's code) or our own. */
const BY_REASON: ReadonlyMap<string, Words> = new Map([
  ...AGORA_UNREACHABLE.map((code) => [code, unreachable] as const),
  ['ServerUnreachable', unreachable],
  ['WebSocket', unreachable],
  ['Timeout', unreachable],
  ['ServiceNotFound', unreachable],
  [ENGINE_LOAD, notLoaded],
]);

/** A ws:// signalling URL on an https page: every browser blocks it (mixed content) before it is sent. */
export const isInsecureRoomUrl = (url: string, pageProtocol: string): boolean => pageProtocol === 'https:' && /^ws:/i.test(url);

const reasonOf = (e: unknown): string =>
  typeof e === 'object' && e !== null && 'reasonName' in e && typeof e.reasonName === 'string' ? e.reasonName : '';

/**
 * The words for a room that would not connect, so the cause is clear instead of a generic retry:
 * a server misconfiguration (ws:// on https, docs/09 §LiveKit), a server that cannot be reached, or
 * a call SDK that did not load.
 */
export function connectFailureText(at: ConnectFailure): string {
  if (isInsecureRoomUrl(at.url, at.pageProtocol)) return E.insecure_url;
  return BY_REASON.get(reasonOf(at.error))?.(at) ?? E.connect_failed;
}
