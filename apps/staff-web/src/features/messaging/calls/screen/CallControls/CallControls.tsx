import { t } from '@ab/web-kit';
import { RoundButton } from '@/features/messaging/calls/screen/RoundButton';
import type { CallControlsProps } from './CallControls.types';

export function CallControls({ session, onToggleMute, onHangup }: CallControlsProps) {
  return (
    <div className="mt-auto flex items-start justify-center gap-10">
      <RoundButton
        label={session.muted ? t.calls.controls.unmute : t.calls.controls.mute}
        icon={session.muted ? 'mic-off' : 'mic'}
        tone="plain"
        pressed={session.muted}
        onClick={onToggleMute}
      />
      <RoundButton label={t.calls.controls.end} icon="call" tone="end" onClick={onHangup} />
    </div>
  );
}
