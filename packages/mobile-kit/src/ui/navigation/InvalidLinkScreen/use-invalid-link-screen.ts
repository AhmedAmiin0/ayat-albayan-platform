import { logWarning } from '../../../lib/log/log';
import { useTheme } from '../../../theme';
import { browserTabPort } from '../browser-tab';
import type { InvalidLinkScreenProps, InvalidLinkScreenView } from './InvalidLinkScreen.types';

export function useInvalidLinkScreen({ url }: InvalidLinkScreenProps): InvalidLinkScreenView {
  const { color } = useTheme();
  return { color, openInBrowser: () => void browserTabPort().open(url).catch(logWarning) };
}
