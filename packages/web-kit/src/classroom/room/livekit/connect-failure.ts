import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ENGINE_LOAD } from '@ab/web-kit/classroom/room/engine';

const UNREACHABLE = 'server_unreachable';

/** What went wrong by livekit-client's ConnectionError reason, or by our own (ENGINE_LOAD). */
const BY_REASON: ReadonlyMap<string, keyof typeof t.classroom.error> = new Map([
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
  /** The join's LiveKit URL (LIVEKIT_URL on the API). */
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
