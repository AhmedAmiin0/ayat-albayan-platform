export interface ToastProps {
  /** Same verb as the action. */
  message: string;
  /** Called after `duration` ms (paused while hovered) or never when omitted. */
  onDismiss?: () => void;
  action?: { label: string; onClick: () => void };
  tone?: 'info' | 'error';
  duration?: number;
  /** Placement tweaks, e.g. `bottom-24` above a pinned bar. */
  className?: string;
}
