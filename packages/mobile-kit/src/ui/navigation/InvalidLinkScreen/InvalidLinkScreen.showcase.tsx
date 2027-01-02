import { View } from 'react-native';
import { space } from '../../../theme';
import { InvalidLinkScreen } from './InvalidLinkScreen';

const LINK = 'https://family.ayatalbayan.com/lesson/expired';
const noop = () => undefined;

/**
 * An old link in Arabic (RTL) and in an LTR frame, a link for another account with its sign-out,
 * and a lesson's link nobody answered, which may be tried again. The kit reads the scheme and the
 * font scale from the device, so dark and a large font are seen by switching them there: the screen
 * scrolls inside both safe areas, so the buttons stay clear of the gesture bar. No motion, so
 * reduced motion needs no variant. Every action is a kit Button: a button role, a spoken label and
 * a 48 pt target (above the 44 pt minimum).
 */
export function InvalidLinkScreenShowcase() {
  return (
    <View style={{ gap: space[4], minHeight: '100%' }}>
      <View style={{ flex: 1 }}>
        <InvalidLinkScreen url={LINK} onHome={noop} />
      </View>
      <View testID="showcase-ltr" style={{ flex: 1, direction: 'ltr' }}>
        <InvalidLinkScreen url={LINK} onHome={noop} />
      </View>
      <View testID="showcase-wrong-account" style={{ flex: 1 }}>
        <InvalidLinkScreen url={LINK} onHome={noop} reason="wrongAccount" onSignOut={noop} />
      </View>
      <View testID="showcase-try-again" style={{ flex: 1 }}>
        <InvalidLinkScreen url={LINK} onHome={noop} reason="lessonNotOpened" onRetry={noop} />
      </View>
    </View>
  );
}
