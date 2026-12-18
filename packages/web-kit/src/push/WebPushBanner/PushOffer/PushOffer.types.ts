export interface PushOfferProps {
  busy: boolean;
  /** The last tap failed; the button stays to try again. */
  failed: boolean;
  onEnable: () => void;
  onLater: () => void;
}
