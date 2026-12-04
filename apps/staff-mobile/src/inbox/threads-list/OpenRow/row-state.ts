import type { VoiceUi } from '@/inbox/composer/voice/use-voice';
import type { OpenRowProps } from './OpenRow.types';

/** The voice UI while a note is recorded or sent: the bar replaces the pill. */
export const recordingOf = <U extends Pick<VoiceUi, 'state'>>(ui: U | null): U | null =>
  ui !== null && ui.state.kind !== 'idle' && ui.state.kind !== 'arming' ? ui : null;

export const nothingToSend = (p: Pick<OpenRowProps, 'text' | 'blocked' | 'staged'>): boolean =>
  (p.text.trim() === '' || p.blocked === true) && !p.staged;

/** While recording, the round button sends the voice note; otherwise the text or file. */
export const sendLocked = (
  p: Pick<OpenRowProps, 'text' | 'blocked' | 'staged' | 'sending'>,
  recording: Pick<VoiceUi, 'state'> | null,
): boolean => p.sending || (recording ? recording.state.kind === 'sending' : nothingToSend(p));
