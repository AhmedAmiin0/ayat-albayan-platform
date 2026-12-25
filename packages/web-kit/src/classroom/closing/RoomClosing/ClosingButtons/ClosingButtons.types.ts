export interface ClosingButtonsProps {
  again: (() => void) | undefined;
  /** `again` reloads the page: its button says that, without the camera. */
  reload: boolean | undefined;
  onBack: (() => void) | undefined;
  busy: boolean;
}
