import type { VoiceUi } from '@/inbox/composer/voice/use-voice';
import { IDLE, roundMode } from '@/inbox/composer/voice/voice-machine';
import type {
  ComposerBoxProps,
  RoundSlotProps,
  Voice,
} from '@/inbox/composer/ComposerBox/ComposerBox.types';

const QUIET: ReadonlySet<string> = new Set(['idle', 'arming']);

/** A recording under way: its bar takes the text row's place. */
export const recordingOf = (ui: VoiceUi | null): VoiceUi | null =>
  ui !== null && !QUIET.has(ui.state.kind) ? ui : null;

/** Nothing to send: a blank or blocked box (a staged file still goes), or past WhatsApp's limit. */
export const sendOff = (p: ComposerBoxProps, tooLong: boolean): boolean =>
  tooLong || ((p.text.trim() === '' || p.blocked === true) && !p.staged);

const micOf = (p: ComposerBoxProps, voice: Voice): VoiceUi | null => {
  const { ui } = voice;
  const state = ui?.state ?? IDLE;
  const records = ui !== null && !voice.inCall;
  const mode = roundMode({ voice: records, text: p.text, staged: p.staged, state });
  return mode === 'mic' ? ui : null;
};

export function roundOf(p: ComposerBoxProps, voice: Voice, tooLong: boolean): RoundSlotProps {
  const mic = micOf(p, voice);
  const recording = recordingOf(voice.ui);
  if (mic !== null || recording === null) {
    return { mic, disabled: p.sending || sendOff(p, tooLong), onSend: p.onSend };
  }
  const sending = p.sending || recording.state.kind === 'sending';
  return { mic: null, disabled: sending, onSend: () => void recording.finish() };
}
