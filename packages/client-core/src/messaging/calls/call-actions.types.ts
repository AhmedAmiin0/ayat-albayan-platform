import type { CallIceServer } from '@ab/shared';
import type { CallPeer } from './call-peer';
import type { CallSession } from './call-phase';
import type { CallPlatform, NoticeAction, PeerMaker } from './call-platform';

/** What the async call steps read and write (CallStore). */
export interface CallRuntime {
  platform: CallPlatform;
  /** Null means the device has no WebRTC, so calls are unsupported. */
  makePeer: PeerMaker | null;
  iceServers: readonly CallIceServer[];
  peer: { current: CallPeer | null };
  /** Bumped by every attempt and hang-up: a step that awaited across one is cancelled. */
  attempt: { current: number };
  setSession: (update: (s: CallSession | null) => CallSession | null) => void;
  currentSession: () => CallSession | null;
  /** When the session learnt its server id (endedOnServer and the 45 s timer count from it). */
  markId: () => void;
  notify: (text: string | null, action?: NoticeAction) => void;
  /** Re-reads /calls/active now. */
  refresh: () => void;
}
