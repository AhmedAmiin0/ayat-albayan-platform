// A voice note's life in the composer (as WhatsApp), as a pure reducer:
// idle → arming → holding → (cancelled | locked | sending) → stopped → sending → idle | failed.

/** A release sooner than this is a tap: nothing is sent, the hint is shown. */
export const MIN_MS = 700;
/** A recording stops (and is kept) at 10 minutes: ~3.6 MB at 48 kbps, within the upload limit. */
export const MAX_MS = 10 * 60_000;

/** A finished recording, with the one clientRequestId every retry of it reuses (rule 8). */
export interface Take {
  uri: string;
  ms: number;
  id: string;
}

export type VoiceState =
  | { kind: 'idle' }
  /** Pressed: the permission, then the recorder is being prepared. */
  | { kind: 'arming' }
  /** Recording while the finger is down. */
  | { kind: 'holding' }
  /** Recording hands-free (slid up, or a screen reader's tap). */
  | { kind: 'locked' }
  /** Stopped and kept (the touch was taken, the app left, 10 minutes): delete or send. */
  | { kind: 'stopped'; take: Take }
  | { kind: 'sending'; take: Take }
  /** Not sent: kept for another try with the same id. */
  | { kind: 'failed'; take: Take };

export type VoiceEvent =
  | { type: 'arm' }
  /** No recording after all: no permission yet, the recorder could not start, or a discard. */
  | { type: 'reset' }
  | { type: 'recording'; locked: boolean }
  | { type: 'lock' }
  | { type: 'keep'; take: Take }
  | { type: 'send'; take: Take }
  | { type: 'sent' }
  | { type: 'fail' };

export const IDLE: VoiceState = { kind: 'idle' };

type VoiceKind = VoiceState['kind'];
type EventMap = { [E in VoiceEvent as E['type']]: E };
type Steps = { [K in keyof EventMap]: (s: VoiceState, e: EventMap[K]) => VoiceState };

const LIVE_KINDS: ReadonlySet<VoiceKind> = new Set(['holding', 'locked']);
const SENDABLE_KINDS: ReadonlySet<VoiceKind> = new Set(['holding', 'locked', 'stopped', 'failed']);
const MIC_KINDS: ReadonlySet<VoiceKind> = new Set(['idle', 'arming', 'holding']);

const live = (s: VoiceState): boolean => LIVE_KINDS.has(s.kind);
const recordingKind = (locked: boolean): 'locked' | 'holding' => (locked ? 'locked' : 'holding');

/** Each event's move; an event that does not apply leaves the state as it is. */
const STEPS: Steps = {
  arm: (s) => (s.kind === 'idle' ? { kind: 'arming' } : s),
  reset: (s) => (s.kind === 'sending' ? s : IDLE),
  recording: (s, e) => (s.kind === 'arming' ? { kind: recordingKind(e.locked) } : s),
  lock: (s) => (s.kind === 'holding' ? { kind: 'locked' } : s),
  keep: (s, e) => (live(s) ? { kind: 'stopped', take: e.take } : s),
  send: (s, e) => (SENDABLE_KINDS.has(s.kind) ? { kind: 'sending', take: e.take } : s),
  sent: (s) => (s.kind === 'sending' ? IDLE : s),
  fail: (s) => (s.kind === 'sending' ? { kind: 'failed', take: s.take } : s),
};

function step<K extends keyof EventMap>(s: VoiceState, type: K, e: EventMap[K]): VoiceState {
  return STEPS[type](s, e);
}

/** The next state; an event that does not apply leaves the state as it is. */
export function voiceReducer(s: VoiceState, e: VoiceEvent): VoiceState {
  return step(s, e.type, e);
}

/** The microphone is open. */
export const isRecording = live;

/** The kept recording a send or retry uses (its id included), or null. */
export const keptTake = (s: VoiceState): Take | null =>
  s.kind === 'stopped' || s.kind === 'failed' ? s.take : null;

/** What lifting the finger does: a hold under MIN_MS is a tap; a locked recording ignores it. */
export function onRelease(s: VoiceState, ms: number): 'too_short' | 'send' | 'none' {
  if (s.kind !== 'holding') return 'none';
  return ms < MIN_MS ? 'too_short' : 'send';
}

interface ModeInput {
  /** Voice notes are possible here: staff, open window, a recorder in this APK, no call. */
  voice: boolean;
  text: string;
  /** A saved reply's file waits in its chip. */
  staged: boolean;
  state: VoiceState;
}

export function roundMode({ voice, text, staged, state }: ModeInput): 'mic' | 'send' {
  if (!voice || text.trim() !== '' || staged) return 'send';
  return MIC_KINDS.has(state.kind) ? 'mic' : 'send';
}

/** The meter's dB (about -60 quiet … 0 loud) as a bar height 0–1. */
export function meterLevel(db: number): number {
  if (!Number.isFinite(db)) return 0;
  return Math.min(1, Math.max(0, (db + 60) / 60));
}
