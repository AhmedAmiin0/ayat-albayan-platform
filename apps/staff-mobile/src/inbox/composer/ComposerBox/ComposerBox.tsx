import { VoiceSlot } from '@/inbox/composer/voice/VoiceSlot';
import type { ComposerBoxProps } from './ComposerBox.types';
import { ComposerRow } from './ComposerRow';
import { useComposerBox } from './use-composer-box';

/** Voice notes only for staff where the APK records; the recorder is keyed by the chat. */
export function ComposerBox(p: ComposerBoxProps) {
  const box = useComposerBox(p);
  if (!box.records) return <ComposerRow p={p} voice={box.noVoice} />;
  return (
    <VoiceSlot key={p.phone} phone={p.phone} onError={p.onFileError} busy={p.sending}>
      {(ui, inCall) => <ComposerRow p={p} voice={{ ui, inCall }} />}
    </VoiceSlot>
  );
}
