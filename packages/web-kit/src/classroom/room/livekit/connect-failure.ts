import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ENGINE_LOAD } from '@ab/web-kit/classroom/room/engine';

const UNREACHABLE = 'server_unreachable';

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
const BY_REASON: ReadonlyMap<string, keyof typeof t.classroom.error> = new Map([
  ...AGORA_UNREACHABLE.map((code) => [code, UNREACHABLE] as const),
  ['ServerUnreachable', UNREACHABLE],
  ['WebSocket', UNREACHABLE],
  ['Timeout', UNREACHABLE],
  ['ServiceNotFound', UNREACHABLE],
  [ENGINE_LOAD, 'engine_load'],
]);

/** A ws:// signalling URL on an https page: every browser blocks it (mixed content) before it is sent. */
export const isInsecureRoomUrl = (url: string, pageProtocol: string): boolean => pageProtocol === 'https:' && /^ws:/i.test(url);

const reasonOf = (e: unknown): string =>
  typeof e === 'object' && e !== null && 'reasonName' in e && typeof e.reasonName === 'string' ? e.reasonName : '';

export interface ConnectFailure {
  /** The join's LiveKit URL (LIVEKIT_URL on the API); '' in a room on Agora. */
  url: string;
  error: unknown;
  /** location.protocol of this page. */
  pageProtocol: string;
}

/**
 * The words for a room that would not connect, so the cause is clear instead of a generic retry:
 * a server misconfiguration (ws:// on https, docs/09 §LiveKit), a server that cannot be reached, or
 * a call SDK that did not load.
 */
export function connectFailureText({ url, error, pageProtocol }: ConnectFailure): string {
  if (isInsecureRoomUrl(url, pageProtocol)) return t.classroom.error.insecure_url;
  return t.classroom.error[BY_REASON.get(reasonOf(error)) ?? 'connect_failed'];
}
