import { ComposerBar, RoundAction } from '@ab/mobile-kit';
import { PillContents } from '@/inbox/composer/pill/ComposerPill';
import { MicHold } from '@/inbox/composer/voice/MicHold';
import { RecordingBar } from '@/inbox/composer/voice/RecordingBar';
import { IDLE, roundMode } from '@/inbox/composer/voice/voice-machine';
import { VoiceNoteLine } from '@/inbox/composer/voice/VoiceNoteLine';
import type { RowProps } from '@/inbox/threads-list/OpenRow/OpenRow.types';
import { recordingOf } from '@/inbox/threads-list/OpenRow/row-state';
import { SendAction } from './SendAction';

/** The pill, then the round button, in reading order: mirrored with the phone's direction. */
export function Row({ p, ui, inCall }: RowProps) {
  const state = ui ? ui.state : IDLE;
  const mode = roundMode({ voice: ui !== null && !inCall, text: p.text, staged: p.staged, state });
  const recording = recordingOf(ui);
  const mic = mode === 'mic' ? ui : null;
  return (
    <ComposerBar
      above={ui ? <VoiceNoteLine note={ui.note} /> : null}
      pill={recording ? <RecordingBar voice={recording} /> : <PillContents {...p} />}
      action={
        mic ? (
          <MicHold voice={mic}>
            <RoundAction mode="mic" />
          </MicHold>
        ) : (
          <SendAction p={p} recording={recording} />
        )
      }
    />
  );
}
