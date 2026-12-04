import { RoundAction } from '@ab/mobile-kit';
import type { SendActionProps } from '@/inbox/threads-list/OpenRow/OpenRow.types';
import { sendLocked } from '@/inbox/threads-list/OpenRow/row-state';

export function SendAction({ p, recording }: SendActionProps) {
  const disabled = sendLocked(p, recording);
  if (recording === null) return <RoundAction mode="send" disabled={disabled} onSend={p.onSend} />;
  return <RoundAction mode="send" disabled={disabled} onSend={() => void recording.finish()} />;
}
