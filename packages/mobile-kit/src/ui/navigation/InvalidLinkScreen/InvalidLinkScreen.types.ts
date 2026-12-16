import type { Palette } from '../../../theme';

export interface InvalidLinkScreenProps {
  /** The https link as it came, opened unchanged in the browser tab. */
  url: string;
  /** Leaves for the app's home screen. */
  onHome: () => void;
}

export interface InvalidLinkScreenView {
  color: Palette;
  /** Opens `url` in an in-app browser tab; a tab that fails to open is logged. */
  openInBrowser: () => void;
}
