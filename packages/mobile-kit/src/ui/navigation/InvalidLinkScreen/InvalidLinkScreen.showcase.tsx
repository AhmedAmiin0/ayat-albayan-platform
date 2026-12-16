import { View } from 'react-native';
import { space } from '../../../theme';
import { InvalidLinkScreen } from './InvalidLinkScreen';

const LINK = 'https://family.ayatalbayan.com/lesson/expired';
const noop = () => undefined;

/**
 * The screen in Arabic (RTL) and in an LTR frame, in the current scheme (flip the device to
 * dark). It has no motion, so reduced motion needs no variant. Both actions are kit Buttons: a
 * button role, a spoken label and a 48 pt target (above the 44 pt minimum).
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
    </View>
  );
}
