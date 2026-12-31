import { Toast } from '@ab/web-kit/components/ui/overlay/Toast';
import type { MuteToastsProps } from './MuteToasts.types';
import { useMuteToasts } from './use-mute-toasts';

/** One toast at a time: the room's other one, `children`, waits for the mute's. */
export function MuteToasts({ room, mute, children }: MuteToastsProps) {
  const { muted } = useMuteToasts({ room });
  if (muted.notice)
    return <Toast message={muted.notice} onDismiss={muted.dismiss} className="bottom-24" />;
  if (mute.toast)
    return (
      <Toast
        message={mute.toast.message}
        tone={mute.toast.tone}
        onDismiss={mute.dismiss}
        className="bottom-24"
      />
    );
  return children;
}
