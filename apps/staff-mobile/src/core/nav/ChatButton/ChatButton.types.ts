export interface ChatButtonProps {
  /** The person's number (E.164): the key the chat opens with; none means no button. */
  phone: string | null | undefined;
  label: string;
  accessibilityLabel?: string;
  /** The screen's one filled button. */
  primary?: boolean;
  /** Runs before the chat opens: a sheet closes first, or the chat opens under Android's modal. */
  onLeave?: () => void;
}

export interface ChatButtonState {
  shown: boolean;
  open: () => void;
}
