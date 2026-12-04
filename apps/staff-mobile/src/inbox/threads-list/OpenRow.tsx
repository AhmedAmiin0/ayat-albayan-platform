import { useState } from 'react';
import { ComposerBar, RoundAction } from '@ab/mobile-kit';
import { PillContents, type PillProps } from '@/inbox/composer/pill/ComposerPill';
import { MicHold } from '@/inbox/composer/voice/MicHold';
import { RecordingBar } from '@/inbox/composer/voice/RecordingBar';
import type { VoiceUi } from '@/inbox/composer/voice/use-voice';
import { IDLE, roundMode } from '@/inbox/composer/voice/voice-machine';
import { VoiceNoteLine } from '@/inbox/composer/voice/VoiceNoteLine';
import { VoiceSlot } from '@/inbox/composer/voice/VoiceSlot';
import { voiceSupported } from '@/inbox/composer/voice/voice-support';

interface OpenRowProps extends PillProps {
  /** A staged file means the round button sends, never records. */
  staged: boolean;
  onSend: () => void;
  /** One send at a time. */
  sending: boolean;
  blocked?: boolean;
}

interface Voice {
  ui: VoiceUi | null;
  inCall: boolean;
}

const recordingOf = (ui: VoiceUi | null): VoiceUi | null =>
  ui !== null && ui.state.kind !== 'idle' && ui.state.kind !== 'arming' ? ui : null;

const nothingToSend = (p: OpenRowProps): boolean =>
  (p.text.trim() === '' || p.blocked === true) && !p.staged;

/** While recording, the round button sends the voice note; otherwise it sends the text. */
function SendAction({ p, recording }: { p: OpenRowProps; recording: VoiceUi | null }) {
  if (recording === null) {
    return <RoundAction mode="send" disabled={p.sending || nothingToSend(p)} onSend={p.onSend} />;
  }
  const disabled = p.sending || recording.state.kind === 'sending';
  return <RoundAction mode="send" disabled={disabled} onSend={() => void recording.finish()} />;
}

/** The pill, then the round button, in reading order: mirrored with the phone's direction. */
function Row({ p, voice }: { p: OpenRowProps; voice: Voice }) {
  const { ui } = voice;
  const mode = roundMode({
    voice: ui !== null && !voice.inCall,
    text: p.text,
    staged: p.staged,
    state: ui?.state ?? IDLE,
  });
  const recording = recordingOf(ui);
  const mic = mode === 'mic' ? ui : null;
  const round = mic ? (
    <MicHold voice={mic}>
      <RoundAction mode="mic" />
    </MicHold>
  ) : (
    <SendAction p={p} recording={recording} />
  );
  return (
    <ComposerBar
      above={ui ? <VoiceNoteLine note={ui.note} /> : null}
      pill={recording ? <RecordingBar voice={recording} /> : <PillContents {...p} />}
      action={round}
    />
  );
}

/** Row order follows reading order so it mirrors; voice notes only for staff where APK records. */
export function OpenRow(p: OpenRowProps) {
  const [records] = useState(voiceSupported);
  if (!p.staff || !records) return <Row p={p} voice={{ ui: null, inCall: false }} />;
  return (
    <VoiceSlot key={p.phone} phone={p.phone} onError={p.onFileError} busy={p.sending}>
      {(ui, inCall) => <Row p={p} voice={{ ui, inCall }} />}
    </VoiceSlot>
  );
}
