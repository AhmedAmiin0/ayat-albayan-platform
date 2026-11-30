import {
  callEntryKind,
  formatCallDuration,
  type ActiveCallView,
  type CallEntryKind,
  type CallView,
} from '@ab/shared';
import { apiErrorCode } from '../../core/http';
import { talkedSeconds, type CallPhase } from './call-phase';

// The calls' sentences, shared by web and mobile. Each app injects its `t.calls`, read on every
// call (the admins' translation overrides land after import).

/** The part of the app's `t.calls` read here. */
export interface CallsText {
  status: { connecting: string; ringing: string; accepting: string; ended: string };
  entry: Record<CallEntryKind, string>;
  mic: { denied: string; unsupported: string };
  /** The API's `code` → its sentence; the three below are always there. */
  errors: Record<string, string> & {
    no_permission: string;
    call_failed: string;
    media_failed: string;
  };
}

const knownErrorText = (text: CallsText, code: string): string | undefined =>
  Object.hasOwn(text.errors, code) ? text.errors[code] : undefined;

const fallbackErrorText = (text: CallsText, code: string): string =>
  code.startsWith('permission_') ? text.errors.no_permission : text.errors.call_failed;

/** An unknown API `code` falls back to the generic call failure text. */
export function callErrorText(error: unknown, text: CallsText): string {
  const code = apiErrorCode(error) ?? '';
  return knownErrorText(text, code) ?? fallbackErrorText(text, code);
}

const PHASE_TEXT: Readonly<Record<CallPhase, (text: CallsText) => string>> = {
  preparing: (text) => text.status.connecting,
  connecting: (text) => text.status.connecting,
  ringing: (text) => text.status.ringing,
  accepting: (text) => text.status.accepting,
  active: (text) => text.entry.live,
  ended: (text) => text.status.ended,
};

/** The phase in words, for the live region: announced on a change only, never every second. */
export function callPhaseText(phase: CallPhase, text: CallsText): string {
  return PHASE_TEXT[phase](text);
}

export function callStatusText(
  phase: CallPhase,
  input: { row: ActiveCallView | undefined; now: number; text: CallsText },
): string {
  return phase === 'active'
    ? formatCallDuration(talkedSeconds(input.row, input.now))
    : callPhaseText(phase, input.text);
}

export function callEntryText(call: CallView, text: CallsText): string {
  const kind = callEntryKind(call);
  const word = text.entry[kind];
  const talked = (kind === 'outgoing' || kind === 'incoming') && call.duration_seconds !== null;
  return talked ? `${word} · ${formatCallDuration(call.duration_seconds ?? 0)}` : word;
}
