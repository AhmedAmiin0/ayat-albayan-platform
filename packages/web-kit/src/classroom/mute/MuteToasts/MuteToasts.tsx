import { Toast } from '@ab/web-kit/components/ui/overlay/Toast';
import type { MuteToastsProps } from './MuteToasts.types';

/** One toast at a time: the room's other one, `children`, waits for the mute's. */
export function MuteToasts({ mute, children }: MuteToastsProps) {
  const { toast, dismiss } = mute;
  if (!toast) return children;
  return (
    <Toast message={toast.message} tone={toast.tone} onDismiss={dismiss} className="bottom-24" />
  );
}
