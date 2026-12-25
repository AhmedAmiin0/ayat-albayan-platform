import { appSideSchema, type AppSide } from '@ab/catalog';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ENGINE_LOAD } from '@ab/web-kit/classroom/room/engine';
import { z } from 'zod';

const E = t.classroom.error;

export interface ConnectFailure {
  /** The join's LiveKit URL (LIVEKIT_URL on the API). */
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

/** What went wrong by livekit-client's ConnectionError reason, or by our own (ENGINE_LOAD). */
const BY_REASON: ReadonlyMap<string, Words> = new Map([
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
