import { VoiceSlot } from '@/inbox/composer/voice/VoiceSlot';
import { Row } from './Row';
import type { OpenRowProps } from './OpenRow.types';
import { useOpenRow } from './use-open-row';

/** Row order follows reading order so it mirrors with the phone's direction. */
export function OpenRow(p: OpenRowProps) {
  const { voice } = useOpenRow(p);
  if (!voice) return <Row p={p} ui={null} inCall={false} />;
  return (
    <VoiceSlot key={p.phone} phone={p.phone} onError={p.onFileError} busy={p.sending}>
      {(ui, inCall) => <Row p={p} ui={ui} inCall={inCall} />}
    </VoiceSlot>
  );
}
