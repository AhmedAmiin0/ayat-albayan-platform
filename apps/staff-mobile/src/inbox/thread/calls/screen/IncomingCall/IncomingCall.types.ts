export interface IncomingCallProps {
  name: string;
  /** The caller's number (E.164): seeds the tone, as on the chat rows. */
  phone: string;
  onAccept: () => void;
  onDecline: () => void;
}
