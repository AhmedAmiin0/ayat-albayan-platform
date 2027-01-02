import type { ButtonVariant } from '../../primitives/Button';

export interface OpenInBrowserProps {
  /** The https link, opened unchanged. */
  url: string;
  /** The button's weight among the ones beside it. */
  variant: ButtonVariant;
}

export interface OpenInBrowserView {
  /** Opens `url` in an in-app browser tab; a tab that fails to open is logged. */
  open: () => void;
  /** The last press opened no browser, in words. */
  problem: string | null;
}
